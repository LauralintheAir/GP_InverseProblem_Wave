const works = document.querySelector('details');
document.addEventListener('click', event => {
  if (!works.contains(event.target)) works.open = false;
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && works.open) {
    works.open = false;
    works.querySelector('summary').focus();
  }
});

const topLink = document.querySelector('.scroll-to-top');
function updateTopLink() {
  topLink.classList.toggle('visible', window.scrollY > 450);
}
window.addEventListener('scroll', updateTopLink, {passive:true});
updateTopLink();

const tabs = [...document.querySelectorAll('.gallery-nav button')];
const slides = document.querySelectorAll('.results-carousel .item');
tabs.forEach((button, index) => {
  button.addEventListener('click', () => {
    tabs.forEach((tab, i) => {
      tab.setAttribute('aria-pressed', i === index);
      slides[i].hidden = i !== index;
    });
  });
  button.addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
  });
});

const copy = document.querySelector('.copy-bibtex-btn');
let reset;
copy.addEventListener('click', async () => {
  const code = document.querySelector('#bibtex-code');
  let copied = false;
  try {
    await navigator.clipboard.writeText(code.textContent);
    copied = true;
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(code);
    try { copied = document.execCommand('copy'); } catch {}
    if (copied) selection.removeAllRanges();
  }
  copy.classList.toggle('copied',copied);
  copy.querySelector('span').textContent = copied ? 'Copied!' : 'Selected — copy manually';
  clearTimeout(reset);
  reset = setTimeout(() => {
    copy.classList.remove('copied');
    copy.querySelector('span').textContent = 'Copy';
  }, 2500);
});
