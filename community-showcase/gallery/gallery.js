import {marked} from 'marked';
import DOMPurify from 'dompurify';
import Prism from 'prismjs';
import skycons from 'skycons';
import '@awesome.me/webawesome/dist/components/button/button.js';
import '@awesome.me/webawesome/dist/components/dialog/dialog.js';
import likely from 'cldr-core/supplemental/likelySubtags.json';
import numbering from 'cldr-core/supplemental/numberingSystems.json';
import en from 'cldr-numbers-full/main/en/numbers.json';
import de from 'cldr-numbers-full/main/de/numbers.json';

const model = await (await fetch('gallery-model.json')).json();
const at = id => document.getElementById(id);
at('orders').innerHTML = model.dropdown;
new bootstrap.Dropdown(at('orders').querySelector('[data-bs-toggle]'));
at('orders').querySelector('[ngbDropdownItem]').onclick = () => at('packed').value = 'Notebook packed';
window.jQuery('#stock').DataTable(model.table);
window.jQuery('#accordion').accordion();
window.jQuery('#flag').on('click', event => window.jQuery(event.target).toggleClass('packed'));
at('move').onclick = () => {
    const motion = Easing.event(12, 'quadratic', {duration: 240});
    motion.on('data', time => { at('parcel').style.transform = 'translateX(' + 100 * time + 'px)'; });
};
Globalize.load(likely, numbering, en, de);
function showPrice() { at('price').value = Globalize(at('locale').value).formatNumber(12345.67); }
at('locale').onchange = showPrice;
showPrice();
at('icons').innerHTML = '<i class="fa-solid ' + model.freeIcon + '"></i>' +
    model.glyph + model.material + model.mdi + model.themify + model.weather;
at('sky').innerHTML = model.sky;
const weather = new (skycons(window))({color: '#284a66'});
weather.add('weather-canvas', model.condition);
weather.play();
at('first').innerHTML = model.firstInput;
JoelPurra.PlusAsTab.setOptions({key: [13, 107]});
at('pretty').innerHTML = model.pretty;
at('pretty').querySelector('pre').classList.add('prettyprint', 'lang-java');
PR.prettyPrint();
at('prism').innerHTML = model.prism;
Prism.highlightAllUnder(at('prism'));
at('help').innerHTML = DOMPurify.sanitize(marked.parse(model.markdown), {
    ALLOWED_TAGS: ['h2', 'p', 'a', 'strong', 'em'],
    ALLOWED_ATTR: ['href'],
    ALLOWED_URI_REGEXP: /^#[a-z0-9_-]+$/i
});
at('dialog-example').innerHTML = model.dialogButton + model.dialog;
at('open-details').onclick = () => at('details').open = true;
toastr.options = model.notification;
at('notify').onclick = () => toastr.info('Notebook ready to pack');
Waves.init();
new Waypoint({element: at('marker'), offset: '70%', handler() {
    at('visits').value = String(Number(at('visits').value) + 1);
    this.destroy();
}});
function identifier(storage, key) {
    if (!storage.getItem(key)) storage.setItem(key, crypto.randomUUID());
    return storage.getItem(key);
}
const identity = await fetch('identity', {method: 'POST', headers: {'Content-Type':'application/json'},
    body: JSON.stringify({device: identifier(localStorage, 'gallery-device'), tab: identifier(sessionStorage, 'gallery-tab')})});
if (!identity.ok) throw new Error('Identity endpoint returned ' + identity.status);
const {device, tab} = await identity.json();
at('identity').value = device + ' / ' + tab;

at('reset-device').onclick = () => {
    localStorage.removeItem('gallery-device');
    location.reload();
};
