// На каждой странице есть своя кнопка «Обсудить проект».
const picker = document.querySelector('.contact-picker');
const discuss = picker.querySelector('.discuss');
const ways = picker.querySelector('.ways');
const closeButton = picker.querySelector('.close');

// Если JavaScript недоступен, в HTML сразу видны ссылки на оба контакта.
function showContacts(open) {
  discuss.hidden = open;
  ways.hidden = !open;
  discuss.setAttribute('aria-expanded', String(open));
}

showContacts(false);
closeButton.hidden = false;

discuss.addEventListener('click', () => {
  showContacts(true);
  ways.querySelector('a').focus();
});

function returnToButton() {
  showContacts(false);
  discuss.focus();
}

closeButton.addEventListener('click', returnToButton);
window.addEventListener('resize', () => {
  if (ways.hidden) return;
  requestAnimationFrame(() => {
    if (!ways.hidden) ways.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  });
});

ways.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') returnToButton();
});

document.addEventListener('click', (event) => {
  if (!picker.contains(event.target)) showContacts(false);
});

const navigation = document.querySelector('.navigation');
if (navigation) {
  // При крупном шрифте браузер может показать только часть ссылки при переходе по Tab.
  document.querySelector('.contact-text').addEventListener('focusin', ({ target }) => {
    if (!target.matches(':focus-visible')) return;
    requestAnimationFrame(() => {
      if (target === document.activeElement) {
        target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
      }
    });
  });

  // Текст можно выделить вручную, даже если браузер не даёт доступ к буферу обмена.
  const draft = document.querySelector('.draft');
  const message = draft.querySelector('p');
  const copy = draft.querySelector('button');
  const status = draft.querySelector('[role="status"]');
  copy.hidden = !navigator.clipboard?.writeText;
  copy.addEventListener('click', async () => {
    status.textContent = '';
    try {
      await navigator.clipboard.writeText(message.textContent);
      status.textContent = 'Сообщение скопировано.';
    } catch {
      window.getSelection().selectAllChildren(message);
      status.textContent = 'Текст выделен. Скопируйте его через меню браузера.';
    }
  });
  draft.addEventListener('toggle', () => {
    if (draft.open) {
      draft.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    } else {
      status.textContent = '';
    }
  });

  // Плавный переход нужен для ссылок внутри страницы. При возврате из проекта
  // браузер сразу откроет #portfolio, не прокручивая все предыдущие разделы.
  document.addEventListener('click', (event) => {
    if (!event.target.closest('a[href^="#"]')) return;
    document.documentElement.classList.add('smooth');
    requestAnimationFrame(() => document.documentElement.classList.remove('smooth'));
  });

  // При смене услуги предыдущее описание может свернуться над местом нажатия.
  document.querySelectorAll('.examples summary').forEach((summary) => {
    summary.addEventListener('click', () => {
      requestAnimationFrame(() => {
        if (!summary.parentElement.open) return;
        const sample = summary.parentElement.nextElementSibling;
        const anchor = sample.getBoundingClientRect().top < summary.getBoundingClientRect().top
          ? sample : summary;
        if (anchor.getBoundingClientRect().top < navigation.getBoundingClientRect().bottom + 8) {
          anchor.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
      });
    });
  });

  // Отмечаем раздел у верхнего края. Короткий подвал не доходит до меню.
  const links = [...navigation.querySelectorAll('a:not(.nav-flower)')];
  const sections = links.map((link) => document.querySelector(link.hash));
  // На iOS разные браузеры используют WebKit, но оформляют панель по-разному.
  const agent = navigator.userAgent;
  const iphoneSafari = /iPhone/.test(agent) && /Version\/[\d.]+ Mobile\/\S+ Safari\/[\d.]+$/.test(agent);
  let current;
  function markSection() {
    const menu = navigation.getBoundingClientRect();
    if (iphoneSafari) {
      document.body.classList.toggle('safari-edge', menu.top >= window.innerHeight - 1);
    }
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    let next;
    const draftInView = draft.open && draft.getBoundingClientRect().top < window.innerHeight;
    if (atEnd || draftInView) {
      next = links[links.length - 1];
    } else if (menu.top <= 1) {
      const line = menu.bottom + (window.innerHeight - menu.bottom) * .25;
      sections.forEach((section, index) => {
        if (section.getBoundingClientRect().top <= line) next = links[index];
      });
    }
    if (next === current) return;
    current?.removeAttribute('aria-current');
    current = next;
    current?.setAttribute('aria-current', 'location');
  }

  window.addEventListener('scroll', markSection, { passive: true });
  window.addEventListener('resize', markSection);
  window.addEventListener('pageshow', markSection);
  draft.addEventListener('toggle', markSection);
  document.querySelector('.examples').addEventListener('toggle', markSection, true);
}

// Содержимое видно сразу. При первом появлении блока запускаем только его анимацию.
if ('IntersectionObserver' in window) {
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const threshold = .12;
  const observer = new IntersectionObserver((entries) => {
    for (const { target, intersectionRatio } of entries) {
      if (intersectionRatio < threshold) continue;
      observer.unobserve(target);
      if (motion.matches) target.classList.add('entered');
    }
  }, { threshold });

  document.querySelectorAll('[data-reveal]').forEach((item) => observer.observe(item));

  // При смене системной настройки уже просмотренные блоки не должны двигаться заново.
  motion.addEventListener('change', () => {
    if (!motion.matches) {
      document.querySelectorAll('.entered').forEach((item) => item.classList.remove('entered'));
    }
  });
}
