/**
 * SUNERA.DEV — Featured Projects Interactive React Island
 * Uses React 18 for calm category filtering and a native <dialog> detail modal.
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
      category: 'AI Application',
      featured: true,
      title: 'OneLine AI',
      summary:
        'An AI-powered application that turns conversations into concise, one-sentence responses.',
      notes:
        'Built around the idea that AI tools do not always need walls of text. OneLine AI distills multi-turn prompts into a single, clear sentence using low-latency inference.',
      highlights: [
        'Flask backend handling prompt constraints and concise response formatting',
        'Groq API integration for fast conversational turnaround',
        'Minimalist frontend focused on readability over visual clutter',
      ],
      stack: ['Python', 'Flask', 'Groq API', 'JavaScript'],
      liveUrl: 'https://github.com/suneradesilva',
      repoUrl: 'https://github.com/suneradesilva',
      artwork: 'oneline',
    },
    {
      id: 'deadline-os',
      index: '02 / PRODUCTIVITY',
      category: 'Productivity',
      featured: false,
      title: 'DeadlineOS',
      summary:
        'An academic and personal deadline management platform designed to help students stay organized.',
      notes:
        'Designed for university life where coursework, club responsibilities, and personal projects overlap. Emphasizes calm prioritization instead of noisy notifications.',
      highlights: [
        'Component-driven React UI with fast Vite bundling',
        'Clear timeline grouping for upcoming modules and milestones',
        'Calm visual hierarchy built for daily focus',
      ],
      stack: ['React', 'Vite', 'JavaScript'],
      liveUrl: null,
      repoUrl: 'https://github.com/suneradesilva',
      artwork: 'deadline',
    },
    {
      id: 'codemotion',
      index: '03 / DEVELOPER TOOL',
      category: 'Developer Tool',
      featured: false,
      title: 'CodeMotion',
      summary:
        'An exploration of visualizing code execution and program flow.',
      notes:
        'An interactive frontend experiment focused on making abstract execution steps, call stacks, and state transitions easier to see and reason about.',
      highlights: [
        'Step-by-step visual flow representation in the browser',
        'Vanilla JavaScript state modeling with clean SVG rendering',
        'Built as a learning aid for understanding execution order',
      ],
      stack: ['JavaScript', 'Frontend visualization'],
      liveUrl: null,
      repoUrl: 'https://github.com/suneradesilva',
      artwork: 'codemotion',
    },
    {
      id: 'experiments',
      index: '04 / EXPERIMENT',
      category: 'Experiment',
      featured: false,
      title: 'More experiments coming soon.',
      summary:
        'A space for smaller experiments, prototypes and things you’re learning.',
      notes:
        'Small weekend prototypes exploring Linux tooling, cloud deployments, and calm interface micro-interactions as I continue my studies at Moratuwa.',
      highlights: [
        'Ongoing sandbox for systems, networking, and web UI notes',
        'Iterating in public as new concepts turn into small tools',
      ],
      stack: ['Linux', 'Cloud', 'Web UI'],
      liveUrl: null,
      repoUrl: null,
      artwork: 'experiment',
    },
  ];

  var CATEGORIES = ['All', 'AI Application', 'Productivity', 'Developer Tool', 'Experiment'];

  function ProjectArtwork(props) {
    var type = props.type;

    if (type === 'oneline') {
      return e(
        'svg',
        { viewBox: '0 0 360 200', fill: 'none', className: 'project-svg', 'aria-hidden': 'true' },
        e('rect', { x: 46, y: 34, width: 268, height: 132, rx: 14, fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)' }),
        e('rect', { x: 68, y: 58, width: 112, height: 10, rx: 5, fill: 'var(--border-subtle)' }),
        e('rect', { x: 68, y: 78, width: 164, height: 10, rx: 5, fill: 'var(--border-subtle)' }),
        e('path', { d: 'M68 112h224', stroke: 'var(--border-subtle)', strokeDasharray: '4 4' }),
        e('circle', { cx: 74, cy: 135, r: 5, fill: 'var(--accent)' }),
        e('rect', { x: 90, y: 130, width: 190, height: 10, rx: 5, fill: 'var(--accent)', opacity: '0.85' })
      );
    }

    if (type === 'deadline') {
      return e(
        'svg',
        { viewBox: '0 0 360 200', fill: 'none', className: 'project-svg', 'aria-hidden': 'true' },
        e('rect', { x: 46, y: 32, width: 268, height: 136, rx: 14, fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)' }),
        e('rect', { x: 66, y: 54, width: 228, height: 26, rx: 7, fill: 'var(--bg-canvas)', stroke: 'var(--border-subtle)' }),
        e('circle', { cx: 82, cy: 67, r: 5, stroke: 'var(--accent)', strokeWidth: '1.8' }),
        e('rect', { x: 98, y: 63, width: 96, height: 8, rx: 4, fill: 'var(--text-primary)', opacity: '0.65' }),
        e('rect', { x: 244, y: 63, width: 34, height: 8, rx: 4, fill: 'var(--accent)', opacity: '0.7' }),
        e('rect', { x: 66, y: 90, width: 228, height: 26, rx: 7, fill: 'var(--bg-canvas)', stroke: 'var(--border-subtle)' }),
        e('circle', { cx: 82, cy: 103, r: 5, fill: 'var(--accent)' }),
        e('rect', { x: 98, y: 99, width: 120, height: 8, rx: 4, fill: 'var(--text-muted)', opacity: '0.45' }),
        e('rect', { x: 66, y: 126, width: 228, height: 26, rx: 7, fill: 'var(--bg-canvas)', stroke: 'var(--border-subtle)' }),
        e('circle', { cx: 82, cy: 139, r: 5, stroke: 'var(--border-strong)', strokeWidth: '1.8' }),
        e('rect', { x: 98, y: 135, width: 82, height: 8, rx: 4, fill: 'var(--text-muted)', opacity: '0.45' })
      );
    }

    if (type === 'codemotion') {
      return e(
        'svg',
        { viewBox: '0 0 360 200', fill: 'none', className: 'project-svg', 'aria-hidden': 'true' },
        e('rect', { x: 52, y: 74, width: 64, height: 52, rx: 10, fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)' }),
        e('rect', { x: 148, y: 46, width: 64, height: 48, rx: 10, fill: 'var(--bg-surface)', stroke: 'var(--accent)', strokeWidth: '1.6' }),
        e('rect', { x: 148, y: 110, width: 64, height: 48, rx: 10, fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)' }),
        e('rect', { x: 244, y: 74, width: 64, height: 52, rx: 10, fill: 'var(--bg-surface)', stroke: 'var(--border-subtle)' }),
        e('path', { d: 'M116 100c16 0 16-30 32-30M116 100c16 0 16 34 32 34M212 70c16 0 16 30 32 30', stroke: 'var(--accent)', strokeWidth: '1.6', strokeLinecap: 'round' }),
        e('circle', { cx: 180, cy: 70, r: 5, fill: 'var(--accent)' })
      );
    }

    return e(
      'svg',
      { viewBox: '0 0 360 200', fill: 'none', className: 'project-svg', 'aria-hidden': 'true' },
      e('circle', { cx: 180, cy: 100, r: 52, stroke: 'var(--border-strong)', strokeDasharray: '5 5' }),
      e('circle', { cx: 180, cy: 100, r: 28, fill: 'var(--bg-surface)', stroke: 'var(--accent)', strokeWidth: '1.5' }),
      e('path', { d: 'M180 89v22M169 100h22', stroke: 'var(--accent-text)', strokeWidth: '1.6', strokeLinecap: 'round' })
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

    var filteredProjects =
      activeFilter === 'All'
        ? PROJECTS
        : PROJECTS.filter(function (project) {
            return project.category === activeFilter;
          });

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
          'span',
          { className: 'projects-count' },
          filteredProjects.length + (filteredProjects.length === 1 ? ' project' : ' projects')
        )
      ),

      e(
        'div',
        { className: 'projects-grid' },
        filteredProjects.map(function (project) {
          return e(
            'article',
            { key: project.id, className: 'project-card' },
            e(
              'div',
              { className: 'project-preview' },
              e(
                'div',
                { className: 'project-preview-art' },
                e(ProjectArtwork, { type: project.artwork })
              ),
              project.featured
                ? e('span', { className: 'project-badge-featured' }, 'Featured')
                : null
            ),
            e(
              'div',
              { className: 'project-body' },
              e('p', { className: 'project-index mono-label' }, project.index),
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
                  e('span', { 'aria-hidden': 'true' }, '→')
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
                      'Live demo ↗'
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
                      'GitHub ↗'
                    )
                  : null
              )
            )
          );
        })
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
                  e('p', { className: 'mono-label' }, selectedProject.index),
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
                e('p', { className: 'modal-summary' }, selectedProject.summary),
                e('p', { className: 'modal-notes' }, selectedProject.notes),
                e(
                  'div',
                  null,
                  e(
                    'p',
                    { className: 'modal-highlights-title mono-label' },
                    'Key notes'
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
                        'Live demo ↗'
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
                        'GitHub ↗'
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
