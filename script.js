'use strict';

document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  let activeModal = null;
  let lastFocusedElement = null;

  const focusableSelector = ['a[href]', 'button:not([disabled])', 'input:not([disabled])', 'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]:not([tabindex="-1"])'].join(',');

  function getFocusableElements(container) {
    return [...container.querySelectorAll(focusableSelector)].filter((el) => el.offsetWidth > 0 || el.offsetHeight > 0 || el.getClientRects().length > 0);
  }

  function focusFirstElement(modal) {
    const elements = getFocusableElements(modal);
    if (elements.length > 0) {
      elements[0].focus();
    } else {
      modal.setAttribute('tabindex', '-1');
      modal.focus();
    }
  }

  function trapFocus(event, modal) {
    if (event.key !== 'Tab') return;
    const elements = getFocusableElements(modal);
    if (elements.length === 0) {
      event.preventDefault();
      return;
    }
    const first = elements[0];
    const last = elements[elements.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    }
    if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function openModal(modal, trigger = null) {
    if (!modal) return;
    if (activeModal && activeModal !== modal) closeModal(activeModal, false);
    lastFocusedElement = trigger || document.activeElement;
    activeModal = modal;
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    modal.setAttribute('aria-modal', 'true');
    body.style.overflow = 'hidden';
    window.setTimeout(() => focusFirstElement(modal), 20);
  }

  function closeModal(modal = activeModal, restoreFocus = true) {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    modal.setAttribute('aria-modal', 'false');
    if (activeModal === modal) activeModal = null;
    body.style.overflow = '';
    if (restoreFocus && lastFocusedElement && document.body.contains(lastFocusedElement)) {
      window.setTimeout(() => lastFocusedElement.focus(), 20);
    }
  }

  function closeFromBackdrop(event, modal) {
    if (event.target === modal) closeModal(modal);
  }

  /* Reveal sections */
  const revealSections = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    revealSections.forEach((s) => observer.observe(s));
  } else {
    revealSections.forEach((s) => s.classList.add('visible'));
  }

  /* Smooth anchors */
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener('click', (event) => {
      const id = link.getAttribute('href');
      if (!id || id === '#') return;
      const target = document.querySelector(id);
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* Hero parallax: JS only sets CSS variables, it never overwrites transform on the sun */
  const heroBanner = document.querySelector('.hero-japan-banner');
  const heroSun = document.querySelector('.hero-sun');
  let ticking = false;

  function updateHeroParallax() {
    const scrollTop = window.scrollY || 0;
    if (heroBanner) {
      heroBanner.style.setProperty('--banner-scroll-y', `${Math.min(scrollTop * 0.035, 18)}px`);
    }
    if (heroSun) {
      heroSun.style.setProperty('--sun-scroll-y', `${Math.min(scrollTop * 0.018, 9)}px`);
    }
    ticking = false;
  }

  window.addEventListener('scroll', () => {
    if (!ticking) {
      window.requestAnimationFrame(updateHeroParallax);
      ticking = true;
    }
  }, { passive: true });

  /* Booking modal */
  const bookingModal = document.querySelector('.modal');
  const bookingForm = document.querySelector('.modal form');

  document.querySelectorAll('[data-open]').forEach((button) => {
    button.addEventListener('click', () => openModal(bookingModal, button));
  });
  document.querySelector('.close')?.addEventListener('click', () => closeModal(bookingModal));
  bookingModal?.addEventListener('click', (e) => closeFromBackdrop(e, bookingModal));

  bookingForm?.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = new FormData(bookingForm).get('name') || 'Спасибо';
    alert(`${name}, заявка отправлена. Мы свяжемся с вами в ближайшее время.`);
    bookingForm.reset();
    closeModal(bookingModal);
  });

  /* Generic story modal wiring */
  function wireModal(cfg) {
    const modal = document.querySelector(cfg.modal);
    const image = document.querySelector(cfg.image);
    const title = document.querySelector(cfg.title);
    const text = document.querySelector(cfg.text);

    document.querySelectorAll(cfg.trigger).forEach((el) => {
      el.addEventListener('click', () => {
        const item = cfg.data[el.dataset[cfg.key]];
        if (!item || !modal) return;
        image.src = item.image;
        image.alt = item.title;
        title.textContent = item.title;
        text.textContent = item.text;
        openModal(modal, el);
      });
    });

    document.querySelector(cfg.close)?.addEventListener('click', () => closeModal(modal));
    modal?.addEventListener('click', (e) => closeFromBackdrop(e, modal));
    document.querySelector(cfg.action)?.addEventListener('click', (e) => {
      const trigger = e.currentTarget;
      closeModal(modal, false);
      window.setTimeout(() => openModal(bookingModal, trigger), 350);
    });
  }

  const placeData = {
    fuji: { title: 'Фудзияма', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/95a25c29f37f55b54bb8f754a4642d8de4cde928.jpg', text: 'Пагода Тюрейто во Фудзийосиде — один из самых узнаваемых видов Японии. Весной красная пагода особенно выразительно смотрится на фоне цветущей сакуры и снежной вершины Фудзи.' },
    kyoto: { title: 'Киото', image: 'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1000&q=85', text: 'Киото — бывшая императорская столица Японии, где сохранились деревянные кварталы, древние храмы, чайные дома и тихие сады.' },
    tokyo: { title: 'Токио', image: 'https://images.unsplash.com/photo-1513407030348-c983a97b98d8?auto=format&fit=crop&w=1000&q=85', text: 'Токио соединяет неоновые улицы, современные районы, маленькие переулки и традиционные святилища. Каждый квартал ощущается как отдельный город.' },
    kinkakuji: { title: 'Кинкаку-дзи', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/8815619020ea17a80b56358f67f54149cee0669c.jpg', text: 'Золотой павильон Кинкаку-дзи отражается в спокойной воде пруда и окружён садом, выполненным в традиционном японском стиле.' },
    osaka: { title: 'Осака', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/8d1ec5e46900e482101e15663667f6243043d766.jpg', text: 'Замок Осака-дзё — один из главных символов города. Весной его белые стены и зелёные крыши особенно красиво выделяются среди цветущей сакуры.' },
    fushimi: { title: 'Фусими Инари', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/e5b84c1b284e20b56608399601988666604919ef.jpg', text: 'Святилище Фусими Инари знаменито бесконечной чередой оранжевых ворот тории, ведущих по лесной тропе на гору Инари.' },
    miyajima: { title: 'Миядзима', image: 'https://blog.japanwondertravel.com/wp-content/uploads/2018/06/DSC_0627.jpg', text: 'На острове Миядзима находятся знаменитые ворота тории святилища Ицукусима. Во время прилива они словно парят над водой.' },
    nara: { title: 'Нара', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/b1eb9ee4d2a7b403da45a1b7719d7569afc3510a.jpg', text: 'Нара — древняя столица Японии с просторными парками, буддийскими храмами и ручными оленями, свободно гуляющими среди посетителей.' },
    matsumoto: { title: 'Замок Мацумото', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/866ace526662683baf67b2b80183beb25b135904.jpg', text: 'Замок Мацумото называют замком ворона из-за его тёмного фасада. Это один из наиболее хорошо сохранившихся средневековых замков Японии.' },
    autumn: { title: 'Осенний Киото', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/c2676d225d71936bd40a07d95c7457854a733da5.jpg', text: 'Осенью храмы Киото окружает огненная палитра клёнов. Лучшее время для прогулок — раннее утро, когда сады ещё тихие и почти безлюдные.' }
  };

  const contrastData = {
    food: { title: 'Вкус, который остаётся', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/4a645415a3a01624dc3fae02a8968ab3824d772f.jpg', text: 'В маленькой лапшичной на тихой улице Токио хозяин каждое утро варил бульон с пяти часов. Он заметил, что гости сначала фотографируют рамэн, а потом всегда замолкают. По его словам, настоящий вкус Японии начинается в тот момент, когда человек перестаёт спешить.' },
    traditions: { title: 'Время здесь замедляется', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/b963f924aeee5033a3a2994c64995b8c3b41064c.jpg', text: 'Перед чайной церемонией хозяйка долго вытирала чашу белой салфеткой. В этом движении не было ничего случайного: оно означало уважение к гостю и к самому моменту встречи. Через несколько минут никто уже не смотрел на часы.' },
    nature: { title: 'Тишина больших гор', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/e76c9fcbb22c6dab4d5cd58db1b1f7ab626d24b5.jpg', text: 'На рассвете у озера Фудзи долго скрывалась за облаками. Группа уже собиралась уходить, когда ветер раздвинул туман, и гора появилась в отражении воды. Это длилось меньше минуты, но именно этот момент путешественники вспоминали чаще всего.' },
    impressions: { title: 'Город, который не спит', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/72fbffd8d1b994b10b61a55cb3828b86cbcb1d50.jpg', text: 'После полуночи улицы Сибуи стали тише, но не погасли. В одном из переулков музыкант играл на гитаре, пока мимо проходили офисные работники, туристы и продавцы ночных закусок. Токио показал себя не громким мегаполисом, а городом, который умеет не останавливаться.' }
  };

  const routeData = {
    kyoto: { title: 'Киото', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/275ea0bae3df4ebf9e3c24416aa1a88427baa539.jpg', text: 'В Киото один из участников нашей группы решил найти самый тихий храм. Через час он вернулся с картой, двумя новыми знакомыми и котом, который всю дорогу шёл рядом. Храм так и не был найден, зато вечер закончился настоящей прогулкой без маршрута — именно такой, какую обычно вспоминают дольше всего.' },
    tokyo: { title: 'Токио', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/cd7e8b0e293e2561810056df97551a56fb4639aa.jpg', text: 'В первый вечер в Токио мы предложили группе просто перейти перекрёсток Сибуя. На другой стороне оказалось, что никто не знает, куда идти дальше, и это стало началом маленького приключения: рамен, музыкальный автомат, бар на третьем этаже и неожиданный рассвет над городом.' },
    nara: { title: 'Нара', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/b1eb9ee4d2a7b403da45a1b7719d7569afc3510a.jpg', text: 'В Наре один из оленей внимательно выслушал рассказ путешественницы о планах на жизнь, а затем демонстративно отвернулся и пошёл к следующему туристу. Все рассмеялись, но позже она сказала, что впервые за долгое время перестала всё контролировать и просто наслаждалась моментом.' },
    miyajima: { title: 'Миядзима', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/37d103f24c81e67de6110ea2acb0859fb909f7f0.jpg', text: 'На Миядзиме мы пришли к воротам тории во время прилива. Море было настолько спокойным, что казалось — ворота действительно парят в воздухе. Один путешественник сказал, что впервые за много лет никуда не хочет торопиться. И вся группа молча согласилась.' },
    osaka: { title: 'Осака', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/f88ab5b5653369613fd89328be39893739551e59.jpg', text: 'После посещения замка Осака-дзё группа отправилась искать лучшую уличную еду. Спорили долго, поэтому попробовали почти всё: такояки, окономияки и ещё одно блюдо, название которого никто не смог повторить. К концу вечера все решили, что лучший маршрут — тот, где ужин становится отдельной достопримечательностью.' },
    fuji: { title: 'Фудзи', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/0a2ba2af0e86d0c69ff7cb0a161869550ae4bcc5.jpg', text: 'Мы приехали к Фудзи до рассвета, но вершина была скрыта облаками. Пока группа ждала, один участник начал рассказывать смешные истории из детства, и все постепенно забыли о камере. В этот момент облака разошлись, и гора появилась перед нами — словно дождалась правильной паузы.' },
    kamakura: { title: 'Камакура', image: 'https://pplx-res.cloudinary.com/image/upload/pplx_search_images/d8d55e9945d7e995547aeec6574a411ae22f02c6.jpg', text: 'Перед Большим Буддой в Камакуре разговоры становятся тише сами собой. Один путешественник признался, что приехал с длинным списком целей, но за время поездки понял простую вещь: иногда новый опыт начинается не с действия, а с разрешения себе остановиться.' }
  };

  wireModal({ modal: '.place-modal', image: '.place-modal-image', title: '.place-modal-title', text: '.place-modal-description', close: '.place-modal-close', action: '.place-modal-action', trigger: '[data-place]', key: 'place', data: placeData });
  wireModal({ modal: '.contrast-modal', image: '.contrast-modal-image', title: '.contrast-modal-title', text: '.contrast-modal-text', close: '.contrast-modal-close', action: '.contrast-modal-action', trigger: '[data-contrast]', key: 'contrast', data: contrastData });
  wireModal({ modal: '.route-modal', image: '.route-modal-image', title: '.route-modal-title', text: '.route-modal-text', close: '.route-modal-close', action: '.route-modal-action', trigger: '[data-route]', key: 'route', data: routeData });

  /* Keyboard: Escape closes, Tab is trapped inside the active modal */
  document.addEventListener('keydown', (event) => {
    if (!activeModal) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal(activeModal);
      return;
    }
    trapFocus(event, activeModal);
  });
});
