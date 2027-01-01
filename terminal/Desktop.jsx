import React, { useCallback, useEffect, useLayoutEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/jetbrains-mono';
import { Icon, Emblem } from './Icons.jsx';
import { apps, themes } from './shell.js';
import { BrowserView, ClubContent, FilesView, labels, TerminalView } from './Views.jsx';
import { mobileWidth, windowReducer } from './windows.js';
import './desktop.css';

const desktopIcons = ['terminal', 'about', 'events', 'projects', 'team', 'ctf', 'join', 'normal'];
const pinned = ['terminal', 'files', 'browser'];
const defaultArea = { width: 1180, height: 720 };
const wallpapers = ['aurora', 'slate', 'midnight'];

function readSetting(key, allowed) {
  try {
    const value = localStorage.getItem(key);
    return allowed.includes(value) ? value : allowed[0];
  } catch { return allowed[0]; }
}
function saveSetting(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Keep the setting for this session. */ }
}

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);
  return <time dateTime={now.toISOString()} title={now.toLocaleDateString()}>
    {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
  </time>;
}

function Window({ item, active, mobile, area, dispatch, children }) {
  const gesture = useRef(null);
  const start = (event, kind) => {
    if (mobile || item.max || event.button !== 0 || event.target.closest('button')) return;
    gesture.current = { pointer: event.pointerId, startX: event.clientX, startY: event.clientY, bounds: item.bounds, kind };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  };
  const move = event => {
    const g = gesture.current;
    if (!g || g.pointer !== event.pointerId) return;
    const dx = event.clientX - g.startX, dy = event.clientY - g.startY;
    const bounds = g.kind === 'resize' ? {
      ...g.bounds, width: Math.min(area.width - g.bounds.x, g.bounds.width + dx),
      height: Math.min(area.height - g.bounds.y, g.bounds.height + dy)
    } : { ...g.bounds, x: g.bounds.x + dx, y: g.bounds.y + dy };
    dispatch({ type: 'bounds', id: item.id, area, bounds });
  };
  const release = event => { if (gesture.current?.pointer === event.pointerId) gesture.current = null; };
  const label = labels[item.id];
  const full = mobile || item.max;
  const style = full ? { zIndex: item.z } : { left: item.bounds.x, top: item.bounds.y,
    width: item.bounds.width, height: item.bounds.height, zIndex: item.z };
  return <section className={'sudo-window' + (active ? ' is-active' : '') + (full ? ' is-full' : '')}
    style={style} hidden={item.hidden || (mobile && !active)} aria-label={label + ' window'}
    onPointerDown={() => dispatch({ type: 'focus', id: item.id })}>
    <div className="sudo-titlebar" onPointerDown={event => start(event, 'drag')} onPointerMove={move}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onDoubleClick={event => { if (!mobile && !event.target.closest('button')) dispatch({ type: 'max', id: item.id }); }}>
      <div><Icon name={item.id} /><h2>{label}{item.id === 'terminal' && <span>guest@sudo</span>}</h2></div>
      <div className="sudo-window-controls">
        <button type="button" aria-label={'Minimise ' + label} onClick={() => dispatch({ type: 'min', id: item.id })}><Icon name="minimize" /></button>
        {!mobile && <button type="button" aria-label={(item.max ? 'Restore ' : 'Maximise ') + label} onClick={() => dispatch({ type: 'max', id: item.id })}><Icon name={item.max ? 'restore' : 'maximize'} /></button>}
        <button type="button" className="sudo-window-close" aria-label={'Close ' + label} onClick={() => dispatch({ type: 'close', id: item.id })}><Icon name="close" /></button>
      </div>
    </div>
    <div className="sudo-window-body">{children}</div>
    {!full && <span className="sudo-resize" aria-hidden="true" onPointerDown={event => start(event, 'resize')} onPointerMove={move}
      onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} />}
  </section>;
}

function Menu({ type, at, open, changeWallpaper, refresh, boot, normal, exit, close }) {
  const menu = useRef(null);
  useLayoutEffect(() => { menu.current?.querySelector('button')?.focus({ preventScroll: true }); }, [type]);
  const entries = type === 'power' ? [
    ['power', 'Restart boot', boot], ['normal', 'Switch to Normal', normal], ['close', 'Exit', exit]
  ] : type === 'context' ? [
    ['terminal', 'Open Terminal', () => open('terminal')], ['settings', 'Change Wallpaper', changeWallpaper], ['restore', 'Refresh', refresh]
  ] : [...pinned, 'about', 'mission', 'activities', 'events', 'projects', 'team', 'ctf', 'join', 'contact', 'normal']
    .map(app => [app, labels[app], () => open(app)]);
  return <div ref={menu} className={'sudo-menu sudo-menu-' + type} style={at ? { left: at.x, top: at.y } : undefined}
    aria-label={type === 'apps' ? 'Applications' : type === 'power' ? 'Power menu' : 'Desktop menu'} role="group"
    onPointerDown={event => event.stopPropagation()}
    onKeyDown={event => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const items = [...menu.current.querySelectorAll('button')];
      const index = items.indexOf(document.activeElement);
      const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
        (index + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[target].focus();
    }}>
    {entries.map(([icon, label, action]) => <button key={label} type="button" onClick={() => { close(); action(); }}>
      <Icon name={icon} />{label}{type === 'apps' && icon === 'terminal' && <kbd>Ctrl+Alt+T</kbd>}
    </button>)}
  </div>;
}

function Desktop({ onNormal, onExit, onRestart }) {
  const workspace = useRef(null);
  const menuOrigin = useRef(null);
  const area = useRef(defaultArea);
  const [viewport, setViewport] = useState(defaultArea);
  const mobile = viewport.width <= mobileWidth;
  const [desktop, dispatch] = useReducer(windowReducer, { windows: [], focused: null, z: 0 });
  const [menu, setMenu] = useState(null);
  const [selection, setSelection] = useState(null);
  const [theme, setTheme] = useState(() => readSetting('sudo-desktop-theme', themes));
  const [wallpaper, setWallpaper] = useState(() => readSetting('sudo-desktop-wallpaper', wallpapers));
  const [note, setNote] = useState('');
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const open = useCallback((id, path) => {
    if (id === 'normal') { onNormal(); return; }
    if (apps.includes(id)) dispatch({ type: 'open', id, path, area: area.current });
    if (id === 'terminal') requestAnimationFrame(() => {
      workspace.current?.querySelector('.is-active .sudo-command input')?.focus({ preventScroll: true });
    });
  }, [onNormal]);

  useLayoutEffect(() => {
    const measure = () => {
      const { width, height } = workspace.current.getBoundingClientRect();
      if (!width || !height || (width === area.current.width && height === area.current.height)) return;
      const available = { width, height };
      area.current = available;
      setViewport(available);
      dispatch({ type: 'area', area: available });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(workspace.current);
    open('terminal');
    return () => observer.disconnect();
  }, [open]);

  const showMenu = (type, event) => {
    menuOrigin.current = event.currentTarget;
    setMenu(current => current?.type === type ? null : { type });
  };
  const closeMenu = useCallback((restore = false) => {
    setMenu(null);
    if (restore && menuOrigin.current instanceof HTMLElement) menuOrigin.current.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    const handler = event => {
      if (event.key === 'Escape' && menu) { event.preventDefault(); closeMenu(true); }
      if (event.code === 'KeyT' && event.ctrlKey && event.altKey && !event.metaKey) {
        event.preventDefault(); closeMenu(); open('terminal');
      }
      if ((event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) && event.target === workspace.current) {
        event.preventDefault(); setMenu({ type: 'context', at: { x: 16, y: 48 } });
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [menu, closeMenu, open]);

  function announce(message) {
    setNote(message); clearTimeout(timer.current);
    timer.current = setTimeout(() => setNote(''), 1750);
  }
  const changeWallpaper = () => {
    const value = wallpapers[(wallpapers.indexOf(wallpaper) + 1) % wallpapers.length];
    setWallpaper(value); saveSetting('sudo-desktop-wallpaper', value); announce('Wallpaper changed to ' + value + '.');
  };
  const runAction = result => {
    if (result.action === 'close') dispatch({ type: 'close', id: 'terminal' });
    if (result.action === 'open') open(result.app, result.path);
    if (result.action === 'normal') onNormal();
    if (result.action === 'theme') { setTheme(result.theme); saveSetting('sudo-desktop-theme', result.theme); }
  };

  return <div className={'sudo-desktop wallpaper-' + wallpaper} onPointerDown={event => {
    if (!event.target.closest('.sudo-menu, [data-menu-button]')) closeMenu();
  }} onContextMenu={event => {
    if (!event.target.closest('.sudo-workspace') || event.target.closest('.sudo-window, button, .sudo-menu')) return;
    event.preventDefault();
    menuOrigin.current = workspace.current;
    const parent = event.currentTarget.getBoundingClientRect();
    setMenu({ type: 'context', at: {
      x: Math.max(0, Math.min(parent.width - 203, event.clientX - parent.x)),
      y: Math.max(36, Math.min(parent.height - 132, event.clientY - parent.y))
    } });
  }}>
    <div className="sudo-topbar" aria-label="Desktop panel">
      <div className="sudo-top-left">
        <button type="button" className="sudo-apps-toggle" data-menu-button onClick={event => showMenu('apps', event)} aria-expanded={menu?.type === 'apps'}>
          <Icon name="apps" size={15} /><span>Apps</span><Icon name="down" size={12} />
        </button>
        <div className="sudo-pinned" aria-label="App shortcuts">
          {pinned.map(id => <button type="button" key={id} aria-label={'Open ' + labels[id]} title={labels[id]} onClick={() => open(id)}><Icon name={id} size={16} /></button>)}
        </div>
        <div className="sudo-tasks" aria-label="Open windows">
          {desktop.windows.map(item => <button type="button" key={item.id} title={(item.hidden ? 'Restore ' : 'Focus ') + labels[item.id]}
            aria-pressed={desktop.focused === item.id} onClick={() => dispatch({ type: 'focus', id: item.id })}>
            <Icon name={item.id} size={15} /><span>{labels[item.id]}</span>
          </button>)}
        </div>
      </div>
      <div className="sudo-status">
        <span title="Network indicator (decorative)" aria-hidden="true"><Icon name="network" size={15} /></span>
        <span title="Sound indicator (decorative)" aria-hidden="true"><Icon name="sound" size={15} /></span>
        <span title="Battery indicator (decorative)" aria-hidden="true"><Icon name="battery" size={17} /></span>
        <Clock />
        <button type="button" data-menu-button className="sudo-power" aria-label="Power options" aria-expanded={menu?.type === 'power'}
          onClick={event => showMenu('power', event)}><Icon name="power" size={16} /></button>
      </div>
    </div>
    <div className="sudo-workspace" ref={workspace} tabIndex={-1} aria-label="SUDO desktop">
      <Emblem />
      <div className="sudo-wall-brand" aria-hidden="true">SUDO<span>.OS</span></div>
      <nav className="sudo-desktop-icons" aria-label="Desktop icons">
        {desktopIcons.map(id => <button key={id} type="button" aria-pressed={selection === id} onDoubleClick={() => open(id)}
          onClick={event => {
            setSelection(id);
            if (mobile || event.detail === 0) open(id);
          }} onPointerUp={event => {
            if (event.pointerType === 'touch' && !mobile) open(id);
          }}>
          <span className={'sudo-icon-tile tile-' + id}><Icon name={id} size={30} /></span><span>{labels[id]}</span>
        </button>)}
      </nav>
      {desktop.windows.map(item => <Window key={item.id} item={item} area={viewport} active={desktop.focused === item.id && !item.hidden}
        mobile={mobile} dispatch={dispatch}>
        {item.id === 'terminal' ? <TerminalView active={desktop.focused === item.id && !item.hidden} theme={theme} onAction={runAction} />
          : item.id === 'files' ? <FilesView requestedPath={item.path} request={item.request} />
          : item.id === 'browser' ? <BrowserView open={open} /> : <ClubContent id={item.id} open={open} />}
      </Window>)}
    </div>
    <nav className="sudo-mobile-dock" aria-label="Mobile dock">
      {['terminal', 'files', 'browser', 'home'].map(id => <button key={id} type="button" aria-pressed={id !== 'home' && desktop.focused === id}
        onClick={() => {
          if (id === 'home' && desktop.focused) dispatch({ type: 'desktop' });
          else if (id !== 'home') open(id);
        }}><Icon name={id === 'home' ? 'apps' : id} /><span>{id === 'home' ? 'Desktop' : labels[id]}</span></button>)}
    </nav>
    {menu && <Menu type={menu.type} at={menu.at} open={open} changeWallpaper={changeWallpaper} close={closeMenu} boot={onRestart} normal={onNormal} exit={onExit}
      refresh={() => { setSelection(null); announce('Desktop refreshed.'); }} />}
    {note && <div className="sudo-toast" role="status">{note}</div>}
  </div>;
}
let root;
export function mountTerminal(container, callbacks) {
  if (root) return;
  root = createRoot(container);
  root.render(<Desktop {...callbacks} />);
}
export function unmountTerminal() {
  root?.unmount();
  root = undefined;
}
