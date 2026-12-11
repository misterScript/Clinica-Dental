from pathlib import Path
from urllib.parse import urlparse
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
from http.server import ThreadingHTTPServer
from functools import partial
from threading import Thread
from PIL import Image
from serve import RangeHandler

ROOT = Path(__file__).resolve().parents[1]
HTML = ROOT / 'index.html'
EDGE = r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
PREVIEWS = ROOT / '02_DOCUMENTACION' / 'previews'
PREVIEWS.mkdir(exist_ok=True)

for svg in (ROOT / 'assets').rglob('*.svg'):
    ET.parse(svg)
assert Image.open(ROOT / 'assets' / 'images' / 'molar-cutout.png').getchannel('A').getextrema() == (0, 255)

soup = BeautifulSoup(HTML.read_text(encoding='utf-8'), 'html.parser')
ids = {node.get('id') for node in soup.select('[id]')}
for node in soup.select('a[href^="#"]'):
    assert node['href'][1:] in ids, f'Broken anchor: {node["href"]}'
for node in soup.select('[src], link[href]'):
    target = node.get('src') or node.get('href')
    if target and not urlparse(target).scheme and not target.startswith('#'):
        assert (ROOT / target).exists(), f'Missing asset: {target}'

with sync_playwright() as playwright:
    server = ThreadingHTTPServer(('127.0.0.1', 0), partial(RangeHandler, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    base_url = f'http://127.0.0.1:{server.server_port}/'
    browser = playwright.chromium.launch(headless=True, executable_path=EDGE)
    for width, height, name in [(1440, 900, 'desktop'), (390, 844, 'mobile')]:
        page = browser.new_page(viewport={'width': width, 'height': height}, device_scale_factor=1, reduced_motion='reduce')
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.add_init_script("window.__opened=[]; window.open=(url)=>{window.__opened.push(url); return null}")
        page.goto(base_url, wait_until='load')
        page.wait_for_timeout(800)
        assert page.locator('#journey-video').count() == 1
        assert page.locator('.hero-art img, .journey-visual img').count() == 0
        assert page.locator('.hero-cutout').evaluate('(el) => el.complete && el.naturalWidth > 0')
        assert page.locator('.hero-cutout').evaluate('(el) => getComputedStyle(el).opacity') == '1'
        assert page.locator('.header-cta').get_attribute('href') == 'https://app.superclini.com/agendar/clinica-boxdent'
        assert page.locator('.floating-whatsapp').get_attribute('href').startswith('https://wa.me/56999443110?text=')
        page.screenshot(path=str(PREVIEWS / f'{name}.png'))
        shot = Image.open(PREVIEWS / f'{name}.png').convert('RGB')
        hero_area = shot.crop((width // 2 if name == 'desktop' else 0, 200 if name == 'desktop' else 450, width, 760 if name == 'desktop' else 820))
        bright = sum(1 for r, g, b in hero_area.get_flattened_data() if r > 190 and g > 190 and b > 190)
        assert bright > 2000, f'Tooth image invisible: {name}'
        assert page.locator('h1').is_visible()
        assert page.locator('.story-panel').count() == 5
        assert page.locator('body').evaluate('(el) => el.scrollWidth <= innerWidth + 1'), f'Horizontal overflow: {name}'
        page.evaluate("window.scrollTo({top:document.querySelector('#tratamientos').getBoundingClientRect().top + window.scrollY, behavior:'instant'})")
        page.wait_for_function("document.querySelector('.journey').dataset.stage === '1'", timeout=15000)
        page.wait_for_function("(() => { const v=document.querySelector('#journey-video'); return v.currentTime > 4 && !v.seeking && v.readyState >= 2; })()", timeout=15000)
        assert page.locator('.shared-tooth').evaluate('(el) => el.classList.contains("video-ready")'), f'Video journey failed: {name}'
        assert page.locator('.shared-tooth').evaluate('(el) => el.classList.contains("handoff")'), f'Tooth handoff failed: {name}'
        page.screenshot(path=str(PREVIEWS / f'{name}-journey.png'))
        for stage_id, stage_number, title in [('equipo', '2', 'Pulpa'), ('conexion', '3', 'Nervios y vasos'), ('raices', '4', 'Raíces')]:
            page.evaluate("id => window.scrollTo({top:document.getElementById(id).getBoundingClientRect().top + window.scrollY, behavior:'instant'})", stage_id)
            page.wait_for_function("stage => document.querySelector('.journey').dataset.stage === stage", arg=stage_number, timeout=15000)
            assert page.locator('#anatomy-title').inner_text() == title
        page.wait_for_function("document.querySelector('#shared-tooth').classList.contains('show-map')", timeout=15000)
        assert page.locator('.map-label').count() == 5
        assert page.locator('.map-enamel').text_content() == 'Esmalte'
        assert page.locator('.map-dentin').text_content() == 'Dentina'
        assert page.locator('.map-pulp').text_content() == 'Pulpa dental'
        assert page.locator('.map-roots').text_content() == 'Raíces'
        page.screenshot(path=str(PREVIEWS / f'{name}-final.png'))
        if name == 'mobile':
            page.locator('.menu-toggle').click()
            assert page.locator('.primary-nav').is_visible()
            page.locator('.primary-nav a[href="#contacto"]').click()
            assert not page.locator('.primary-nav').is_visible()
        assert page.locator('.contact-actions .button').count() == 2
        assert page.locator('.floating-reserve').get_attribute('href') == 'https://app.superclini.com/agendar/clinica-boxdent'
        assert page.locator('.treatment-gallery img').count() == 3
        page.locator('#contact-form button[type="submit"]').click()
        assert page.locator('#form-result').is_hidden()
        page.locator('#contact-form input[name="name"]').fill('Prueba Sitio')
        page.locator('#contact-form input[name="phone"]').fill('+56912345678')
        page.locator('#contact-form select[name="interest"]').select_option(label='Evaluación')
        page.locator('#contact-form textarea[name="message"]').fill('Quisiera consultar por una evaluación.')
        page.locator('#contact-form button[type="submit"]').click()
        assert page.locator('#form-result').is_visible()
        assert 'Prueba Sitio' in page.locator('#prepared-message').inner_text()
        assert page.evaluate('window.__opened[0].startsWith("https://wa.me/56999443110?text=")')
        page.evaluate("window.scrollTo({top:document.querySelector('#contacto').offsetTop,behavior:'instant'})")
        page.screenshot(path=str(PREVIEWS / f'{name}-contact.png'))
        assert not errors, f'JavaScript errors: {name}: {errors}'
        print(f'{name}: OK, no page errors, no horizontal overflow')
        page.close()
    page = browser.new_page(viewport={'width': 1440, 'height': 900}, reduced_motion='no-preference')
    page.goto(base_url, wait_until='load')
    page.evaluate("window.scrollTo({top:document.querySelector('#clinica').offsetTop + 300, behavior:'instant'})")
    page.wait_for_function("(() => { const v=document.querySelector('#journey-video'); return v.currentTime > .5 && v.currentTime < 4 && !v.seeking && v.readyState >= 2; })()", timeout=20000)
    first_time = page.locator('#journey-video').evaluate('(v) => v.currentTime')
    page.evaluate("window.scrollTo({top:document.querySelector('#tratamientos').getBoundingClientRect().top + window.scrollY, behavior:'instant'})")
    page.wait_for_function("document.querySelector('#journey-video').currentTime > 4 && !document.querySelector('#journey-video').seeking", timeout=20000)
    assert page.locator('#journey-video').evaluate('(v) => v.currentTime') > first_time
    print('normal motion: scroll advances the video')
    page.close()
    browser.close()
    server.shutdown()
