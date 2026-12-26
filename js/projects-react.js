/**
 * SUNERA.DEV — Featured Projects Interactive React Island
 * Uses React 18 + Swiper.js Card Stack ('cards' effect) + native <dialog> modal.
 */

(function () {
  'use strict';

  if (!window.React || !window.ReactDOM) return;

  var e = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  var PROJECTS = [
    {
      id: 'oneline-ai',
      index: '01 / AI APPLICATION',
      date: 'Oct 2026',
      category: 'AI Application',
      featured: true,
      title: 'OneLine AI',
      summary:
        'An AI-powered web app that turns conversations into crisp, single-sentence answers.',
      notes:
        'Inspired by the CS50x introductory lecture, OneLine AI started as a terminal-based chatbot before evolving into my first deployed full-stack AI web app. Connected an HTML, CSS, and JavaScript workspace to a Python (Flask) backend powered by Groq API, then resolved Vercel deployment hurdles via a clean GitHub setup.',
      highlights: [
        'Distraction-free single-sentence response mode backed by Groq API',
        'Full-stack integration connecting HTML/CSS/JS frontend to a Python (Flask) backend',
        'Publicly deployed on Vercel with Git & GitHub version control',
      ],
      stack: ['HTML', 'CSS', 'JavaScript', 'Python (Flask)', 'Groq API', 'Vercel'],
      liveUrl: 'https://one-line-ai-d3i1.vercel.app/',
      repoUrl: 'https://github.com/XsUNERA/OneLineAI',
      image: 'assets/projects/oneline-ai.jpg',
      imageAlt: 'OneLine AI dark minimalist chat interface showing One question. One clear answer.',
    },
    {
      id: 'scamshield-ai',
      index: '02 / AI & CYBERSECURITY',
      date: 'Jul 2026',
      category: 'AI & Security',
      featured: false,
      title: 'ScamShield AI',
      summary:
        'Rapid-response AI triage agent that evaluates suspicious messages, SMS, and emails in real time.',
      notes:
        'Built to help people quickly assess fast-evolving phishing and social-engineering tactics. Powered by Groq LPU inference with Pydantic structured JSON validation to classify threat tiers, score manipulation pressure, extract red flags, and surface actionable containment steps.',
      highlights: [
        'Instant threat classification across Critical, High, Medium, and Low risk tiers',
        'Urgency & psychological manipulation scoring on a 1–10 scale',
        'Red flag extraction for spoofed links, impersonation cues, and suspicious demands',
        'Step-by-step incident response plan deployed on Streamlit Community Cloud',
      ],
      stack: ['Python', 'Streamlit', 'Groq', 'Pydantic', 'GitHub CI/CD'],
      liveUrl: 'https://scamsheild-ai.streamlit.app/',
      repoUrl: 'https://github.com/XsUNERA/ScamSheild-AI',
      image: 'assets/projects/scamshield-ai.png',
      imageAlt: 'ScamShield AI Streamlit app interface for analyzing suspicious messages and threats.',
    },
    {
      id: 'deadline-os',
      index: '03 / PRODUCTIVITY',
      date: '2026',
      category: 'Productivity',
      featured: false,
      title: 'DeadlineOS',
      summary:
        'A calm, unified academic and personal deadline management platform designed to help students stay organized.',
      notes:
        'Designed for university life where coursework, personal routines, and club commitments overlap. Features a quiet dashboard with focus streaks, next critical priority cards, and due-today / upcoming / overdue tracking.',
      highlights: [
        'Unified student dashboard with Today, Upcoming, Overdue, and Completed views',
        'Priority triage cards surfacing critical academic and club deadlines',
        'Component-driven React UI bundled cleanly with Vite',
      ],
      stack: ['React', 'Vite', 'JavaScript'],
      liveUrl: null,
      repoUrl: null,
      image: 'assets/projects/deadline-os.jpg',
      imageAlt: 'DeadlineOS light productivity dashboard showing focus streak, priority card, and task metrics.',
    },
  ];

  var CATEGORIES = ['All', 'AI Application', 'AI & Security', 'Productivity'];

  var REMIX_ARROW_PATHS = {
    right: 'M16.1716 10.9999L10.8076 5.63589L12.2218 4.22168L20 11.9999L12.2218 19.778L10.8076 18.3638L16.1716 12.9999H4V10.9999H16.1716Z',
    left: 'M7.82843 10.9999H20V12.9999H7.82843L13.1924 18.3638L11.7782 19.778L4 11.9999L11.7782 4.22168L13.1924 5.63589L7.82843 10.9999Z',
    upRight: 'M16.0037 9.41421L7.39712 18.0208L5.98291 16.6066L14.5895 8H7.00373V6H18.0037V17H16.0037V9.41421Z',
  };

  function RemixArrow(props) {
    var size = props.size || 16;
    return e(
      'svg',
      {
        className: 'ri-icon',
        viewBox: '0 0 24 24',
        width: size,
        height: size,
        fill: 'currentColor',
        'aria-hidden': 'true',
      },
      e('path', { d: REMIX_ARROW_PATHS[props.dir || 'right'] })
    );
  }

  function ProjectsSection() {
    var filterState = useState('All');
    var activeFilter = filterState[0];
    var setActiveFilter = filterState[1];

    var modalState = useState(null);
    var selectedProject = modalState[0];
    var setSelectedProject = modalState[1];

    var dialogRef = useRef(null);
    var swiperRef = useRef(null);
    var swiperInstanceRef = useRef(null);

    var activeSlideState = useState(0);
    var activeSlideIndex = activeSlideState[0];
    var setActiveSlideIndex = activeSlideState[1];

    var filteredProjects =
      activeFilter === 'All'
        ? PROJECTS
        : PROJECTS.filter(function (project) {
            return project.category === activeFilter;
          });

    var hasMultiple = filteredProjects.length > 1;
    var slideCopies = hasMultiple && filteredProjects.length < 5 ? (filteredProjects.length === 2 ? 3 : 2) : 1;
    var loopedSlides = [];
    for (var copyIdx = 0; copyIdx < slideCopies; copyIdx++) {
      for (var itemIdx = 0; itemIdx < filteredProjects.length; itemIdx++) {
        loopedSlides.push({
          key: filteredProjects[itemIdx].id + '-' + copyIdx,
          project: filteredProjects[itemIdx],
        });
      }
    }

    function requestCloseModal() {
      var dialog = dialogRef.current;
      if (!dialog) return;
      if (window.SuneraDialogs && window.SuneraDialogs.closeTopLayer) {
        window.SuneraDialogs.closeTopLayer(dialog);
      } else {
        dialog.close();
      }
    }

    useEffect(
      function () {
        setActiveSlideIndex(0);
        if (!window.Swiper || !swiperRef.current) return;
        var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        var swiper = new window.Swiper(swiperRef.current, {
          effect: 'cards',
          loop: hasMultiple,
          loopAdditionalSlides: hasMultiple ? 2 : 0,
          grabCursor: true,
          speed: reducedMotion ? 0 : 420,
          cardsEffect: {
            perSlideOffset: 9,
            perSlideRotate: 2.5,
            rotate: true,
            slideShadows: false,
          },
          keyboard: {
            enabled: true,
          },
          on: {
            slideChange: function (instance) {
              if (!filteredProjects.length) return;
              setActiveSlideIndex(instance.realIndex % filteredProjects.length);
            },
          },
        });

        swiperInstanceRef.current = swiper;

        return function () {
          swiperInstanceRef.current = null;
          swiper.destroy(true, true);
        };
      },
      [activeFilter]
    );

    useEffect(
      function () {
        var dialog = dialogRef.current;
        if (!dialog || !selectedProject) return;
        dialog.removeAttribute('data-closing');
        if (!dialog.open) {
          dialog.showModal();
        }
      },
      [selectedProject]
    );

    useEffect(function () {
      var dialog = dialogRef.current;
      if (!dialog) return;
      dialog.setAttribute('closedby', 'any');

      var handleClose = function () {
        setSelectedProject(null);
      };

      var handleCancel = function (event) {
        if (event.cancelable) {
          event.preventDefault();
          requestCloseModal();
        }
      };

      dialog.addEventListener('close', handleClose);
      dialog.addEventListener('cancel', handleCancel);

      if (
        window.SuneraDialogs &&
        window.SuneraDialogs.enableLightDismissFallback
      ) {
        window.SuneraDialogs.enableLightDismissFallback(dialog, requestCloseModal);
      }

      return function () {
        dialog.removeEventListener('close', handleClose);
        dialog.removeEventListener('cancel', handleCancel);
      };
    }, []);

    return e(
      React.Fragment,
      null,
      e(
        'div',
        { className: 'projects-toolbar' },
        e(
          'div',
          { className: 'filter-group', role: 'group', 'aria-label': 'Filter projects by category' },
          CATEGORIES.map(function (category) {
            return e(
              'button',
              {
                key: category,
                type: 'button',
                className: 'filter-btn',
                'aria-pressed': activeFilter === category ? 'true' : 'false',
                onClick: function () {
                  setActiveFilter(category);
                },
              },
              category
            );
          })
        ),
        e(
          'div',
          { className: 'projects-toolbar-right' },
          e(
            'span',
            { className: 'projects-count' },
            filteredProjects.length + (filteredProjects.length === 1 ? ' project' : ' projects')
          ),
          filteredProjects.length > 1
            ? e(
                'div',
                { className: 'swiper-nav-buttons', 'aria-label': 'Projects card stack controls' },
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'swiper-arrow-btn',
                    'aria-label': 'Previous project card',
                    onClick: function () {
                      if (swiperInstanceRef.current) {
                        swiperInstanceRef.current.slidePrev();
                      }
                    },
                  },
                  e(RemixArrow, { dir: 'left', size: 18 })
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'swiper-arrow-btn',
                    'aria-label': 'Next project card',
                    onClick: function () {
                      if (swiperInstanceRef.current) {
                        swiperInstanceRef.current.slideNext();
                      }
                    },
                  },
                  e(RemixArrow, { dir: 'right', size: 18 })
                )
              )
            : null
        )
      ),

      e(
        'div',
        { className: 'projects-stack-stage' },
        e(
          'div',
          {
            key: activeFilter,
            ref: swiperRef,
            className: 'swiper projects-swiper',
          },
          e(
            'div',
            { className: 'swiper-wrapper' },
            loopedSlides.map(function (slideItem) {
              var project = slideItem.project;
              return e(
                'div',
                { key: slideItem.key, className: 'swiper-slide' },
                e(
                  'article',
                  { className: 'project-card' },
                  project.featured
                    ? e('div', { className: 'magic-border-beam', 'aria-hidden': 'true' })
                    : null,
                  e(
                    'div',
                    { className: 'project-preview' },
                    e('img', {
                      src: project.image,
                      alt: project.imageAlt,
                      width: 1917,
                      height: 867,
                      loading: 'lazy',
                      className: 'project-preview-img',
                    }),
                    project.featured
                      ? e('span', { className: 'project-badge-featured' }, 'Featured')
                      : null
                  ),
                  e(
                    'div',
                    { className: 'project-body' },
                    e(
                      'div',
                      { className: 'project-header-meta' },
                      e('p', { className: 'project-index mono-label' }, project.index),
                      e('span', { className: 'mono-label' }, project.date)
                    ),
                    e('h3', { className: 'project-title' }, project.title),
                    e('p', { className: 'project-desc' }, project.summary),
                    e(
                      'ul',
                      { className: 'project-stack', 'aria-label': 'Technologies used' },
                      project.stack.map(function (tech) {
                        return e('li', { key: tech, className: 'stack-pill' }, tech);
                      })
                    ),
                    e(
                      'div',
                      { className: 'project-actions' },
                      e(
                        'button',
                        {
                          type: 'button',
                          className: 'project-detail-btn',
                          onClick: function () {
                            setSelectedProject(project);
                          },
                        },
                        'View details',
                        e(RemixArrow, { dir: 'right', size: 15 })
                      ),
                      project.liveUrl
                        ? e(
                            'a',
                            {
                              href: project.liveUrl,
                              target: '_blank',
                              rel: 'noopener noreferrer',
                              className: 'project-ext-link',
                            },
                            'Live demo',
                            e(RemixArrow, { dir: 'upRight', size: 15 })
                          )
                        : null,
                      project.repoUrl
                        ? e(
                            'a',
                            {
                              href: project.repoUrl,
                              target: '_blank',
                              rel: 'noopener noreferrer',
                              className: 'project-ext-link',
                            },
                            'GitHub',
                            e(RemixArrow, { dir: 'upRight', size: 15 })
                          )
                        : null
                    )
                  )
                )
              );
            })
          )
        ),

        filteredProjects.length > 1
          ? e(
              'div',
              { className: 'swiper-pagination projects-pagination', role: 'tablist', 'aria-label': 'Project slides' },
              filteredProjects.map(function (project, idx) {
                var isActive = idx === activeSlideIndex;
                return e('button', {
                  key: project.id,
                  type: 'button',
                  className: 'swiper-pagination-bullet' + (isActive ? ' swiper-pagination-bullet-active' : ''),
                  'aria-label': 'Go to ' + project.title,
                  'aria-current': isActive ? 'true' : undefined,
                  onClick: function () {
                    if (swiperInstanceRef.current) {
                      swiperInstanceRef.current.slideToLoop(idx);
                    }
                  },
                });
              })
            )
          : null
      ),

      e(
        'dialog',
        {
          ref: dialogRef,
          className: 'project-modal',
          'aria-labelledby': 'project-modal-title',
        },
        selectedProject
          ? e(
              React.Fragment,
              null,
              e(
                'div',
                { className: 'modal-header' },
                e(
                  'div',
                  null,
                  e(
                    'p',
                    { className: 'mono-label' },
                    selectedProject.index + ' · ' + selectedProject.date
                  ),
                  e('h1', { id: 'project-modal-title' }, selectedProject.title)
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'modal-close-btn',
                    'aria-label': 'Close project details',
                    autoFocus: true,
                    onClick: requestCloseModal,
                  },
                  e(
                    'svg',
                    {
                      viewBox: '0 0 20 20',
                      width: 16,
                      height: 16,
                      fill: 'none',
                      stroke: 'currentColor',
                      strokeWidth: 1.7,
                      strokeLinecap: 'round',
                      'aria-hidden': 'true',
                    },
                    e('path', { d: 'M5 5l10 10M15 5L5 15' })
                  )
                )
              ),
              e(
                'div',
                { className: 'modal-body' },
                e(
                  'div',
                  { className: 'modal-preview' },
                  e('img', {
                    src: selectedProject.image,
                    alt: selectedProject.imageAlt,
                    width: 1917,
                    height: 867,
                    className: 'modal-preview-img',
                  })
                ),
                e('p', { className: 'modal-summary' }, selectedProject.summary),
                e('p', { className: 'modal-notes' }, selectedProject.notes),
                e(
                  'div',
                  null,
                  e(
                    'p',
                    { className: 'modal-highlights-title mono-label' },
                    'Key highlights'
                  ),
                  e(
                    'ul',
                    { className: 'modal-highlights' },
                    selectedProject.highlights.map(function (item, idx) {
                      return e('li', { key: idx }, item);
                    })
                  )
                ),
                e(
                  'ul',
                  { className: 'project-stack', 'aria-label': 'Technology stack' },
                  selectedProject.stack.map(function (tech) {
                    return e('li', { key: tech, className: 'stack-pill' }, tech);
                  })
                )
              ),
              e(
                'div',
                { className: 'modal-footer' },
                e(
                  'div',
                  { className: 'modal-links' },
                  selectedProject.liveUrl
                    ? e(
                        'a',
                        {
                          href: selectedProject.liveUrl,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                          className: 'btn btn-primary',
                        },
                        'Live demo',
                        e(RemixArrow, { dir: 'upRight', size: 16 })
                      )
                    : null,
                  selectedProject.repoUrl
                    ? e(
                        'a',
                        {
                          href: selectedProject.repoUrl,
                          target: '_blank',
                          rel: 'noopener noreferrer',
                          className: 'btn btn-secondary',
                        },
                        'GitHub',
                        e(RemixArrow, { dir: 'upRight', size: 16 })
                      )
                    : null
                ),
                e(
                  'button',
                  {
                    type: 'button',
                    className: 'btn btn-secondary',
                    onClick: requestCloseModal,
                  },
                  'Close'
                )
              )
            )
          : null
      )
    );
  }

  var mountNode = document.getElementById('projects-root');
  if (mountNode) {
    var root = ReactDOM.createRoot(mountNode);
    root.render(e(ProjectsSection));
  }
})();
