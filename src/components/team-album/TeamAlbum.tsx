'use client';

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { avatarImage } from '@/lib/avatars';
import styles from './TeamAlbum.module.css';

import TeamFormation, { AlbumIcon as Icon, AlbumPortrait as Portrait, type AlbumPerson } from './TeamFormation';
export type { AlbumPerson } from './TeamFormation';
type Props = {
  participants: AlbumPerson[]; members: string[]; captainId: string | null;
  disabled: boolean; locked: boolean; now: string; closesAt: string;
  saving: boolean; pendingIds: string[];
  backHref?: string;
  onChange: (members: string[], captainId: string | null) => Promise<boolean>;
  onConfirmed: () => void;
};
type Mode = 'members' | 'captain';
type Drag = { id: string; pointerId: number; x: number; y: number; touch: boolean; active: boolean; source: DOMRect; timer?: number; ghost?: HTMLImageElement };
export default function TeamAlbum({ participants, members, captainId, disabled, locked, saving, pendingIds, now, closesAt, onChange, onConfirmed, backHref }: Props) {
  const [mode, setMode] = useState<Mode>('members');
  const [feedback, setFeedback] = useState('');
  const [working, setWorking] = useState(false);
  const root = useRef<HTMLDivElement>(null), stage = useRef<HTMLElement>(null), collection = useRef<HTMLElement>(null), command = useRef<HTMLButtonElement>(null);
  const drag = useRef<Drag | null>(null), suppressClick = useRef(false), pending = useRef(false);
  const mounted = useRef(true), feedbackTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const visited = useRef(false);
  const frames = useRef(new Set<number>()), animations = useRef(new Set<Animation>()), flights = useRef(new Set<HTMLImageElement>());
  const people = [...participants].sort((a,b)=>a.lastName.localeCompare(b.lastName,'it')||a.firstName.localeCompare(b.firstName,'it'));
  const byId = new Map(people.map(person=>[person.id,person]));
  const complete = members.length===7 && captainId!==null && members.includes(captainId);
  const blocked = disabled || working || locked;
  const visible = mode==='members' ? people : people.filter(person=>members.includes(person.id));
  const fullName = (person: AlbumPerson) => `${person.firstName} ${person.lastName}`;

  useEffect(()=>{
    mounted.current=true;
    const reset=visited.current?window.setTimeout(()=>{setMode('members');setFeedback('');},0):undefined;visited.current=true;
    const scheduledFrames=frames.current,activeAnimations=animations.current,activeFlights=flights.current;
    const surface=root.current, banner=stage.current;
    const measure=()=>{
      surface?.style.setProperty('--stage-height',`${(banner?.getBoundingClientRect().height ?? 260)+18}px`);
    };
    const observer=new ResizeObserver(measure); if(banner)observer.observe(banner);measure();
    const preventScroll=(event: TouchEvent)=>{if(drag.current?.active&&event.cancelable)event.preventDefault();};
    document.addEventListener('touchmove',preventScroll,{passive:false});
    return ()=>{
      mounted.current=false;clearTimeout(reset);observer.disconnect();document.removeEventListener('touchmove',preventScroll);
      if(feedbackTimer.current)clearTimeout(feedbackTimer.current);
      if(drag.current?.timer)clearTimeout(drag.current.timer);drag.current?.ghost?.remove();drag.current=null;
      for(const frame of scheduledFrames)cancelAnimationFrame(frame);scheduledFrames.clear();
      for(const animation of activeAnimations)animation.cancel();activeAnimations.clear();
      for(const flight of activeFlights)flight.remove();activeFlights.clear();
    };
  },[]);
  function nextFrame(callback:()=>void) {
    const id=requestAnimationFrame(()=>{frames.current.delete(id);if(mounted.current)callback();});frames.current.add(id);
  }
  function announce(message:string) {
    if(feedbackTimer.current)clearTimeout(feedbackTimer.current);setFeedback(message);
    feedbackTimer.current=setTimeout(()=>{if(mounted.current)setFeedback('');},2400);
  }
  function go(next:Mode, focusCommand=false) {
    setFeedback('');setMode(next);
    nextFrame(()=>{
      collection.current?.scrollIntoView({block:'start',behavior:'instant'});
      if(focusCommand)command.current?.focus({preventScroll:true});
      else collection.current?.querySelector<HTMLButtonElement>('[data-team-member]')?.focus({preventScroll:true});
    });
  }
  async function save(nextMembers:string[], nextCaptain:string|null) {
    if(blocked||pending.current)return false;
    pending.current=true;setWorking(true);
    try { return await onChange(nextMembers,nextCaptain); }
    finally {pending.current=false;if(mounted.current)setWorking(false);}
  }
  function fly(person:AlbumPerson, source:DOMRect) {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    nextFrame(()=>nextFrame(()=>{
      const target=root.current?.querySelector<HTMLElement>(`[data-cast-id="${person.id}"] img`), src=avatarImage(person.avatarId);
      if(!target||!src)return;
      const destination=target.getBoundingClientRect(),size=Math.max(50,Math.min(source.width,110));
      const image=document.createElement('img');image.src=src;image.alt='';image.className=styles['flying-portrait'];
      Object.assign(image.style,{left:`${source.left+source.width/2-size/2}px`,top:`${source.top+source.height/2-size/2}px`,width:`${size}px`,height:`${size}px`});
      document.body.append(image);flights.current.add(image);
      const dx=destination.left+destination.width/2-(source.left+source.width/2),dy=destination.top+destination.height/2-(source.top+source.height/2);
      void image.decode().catch(()=>{}).then(()=>{
        if(!mounted.current){image.remove();flights.current.delete(image);return;}
        const animation=image.animate([{transform:'translate(0,0) scale(1)',opacity:1},{transform:`translate(${dx*.4}px,${dy*.25-55}px) scale(1.12) rotate(-12deg)`,opacity:1,offset:.4},{transform:`translate(${dx}px,${dy}px) scale(.5) rotate(6deg)`,opacity:0}],{duration:500,easing:'cubic-bezier(.2,.8,.2,1)'});
        animations.current.add(animation);
        const done=()=>{image.remove();flights.current.delete(image);animations.current.delete(animation);};
        void animation.finished.then(done,done);
      });
    }));
  }
  async function toggle(id:string, source?:DOMRect) {
    const person=byId.get(id);if(!person||mode!=='members'||blocked)return;
    const selected=members.includes(id);if(!selected&&members.length>=7)return;
    const next=selected?members.filter(value=>value!==id):[...members,id];
    const persisted=onChange(next,captainId===id?null:captainId);
    if(!selected&&source)fly(person,source);
    if(await persisted){
      if(!mounted.current)return;
      announce(`${person.firstName} ${selected?'rimosso dalla squadra.':'entra in squadra.'}`);
    }
  }
  async function choose(id:string) {
    if(mode!=='captain'||members.length!==7||!members.includes(id)||captainId===id)return;
    if(await onChange(members,id)){if(mounted.current)announce(`${byId.get(id)?.firstName} è il capitano.`);}
  }
  async function primary() {
    if(blocked||saving)return;
    if(mode==='members'&&members.length===7)go('captain');
    else if(mode==='captain'&&complete&&await save(members,captainId)){if(mounted.current)onConfirmed();}
  }
  function startDrag(action:Drag, element:HTMLButtonElement) {
    if(drag.current!==action)return;
    action.active=true;suppressClick.current=true;
    const src=avatarImage(byId.get(action.id)?.avatarId ?? '');if(!src)return;
    action.ghost=document.createElement('img');action.ghost.src=src;action.ghost.alt='';action.ghost.className=styles['drag-ghost'];
    Object.assign(action.ghost.style,{left:`${action.x}px`,top:`${action.y}px`});document.body.append(action.ghost);
    element.setPointerCapture?.(action.pointerId);stage.current?.classList.add(styles['drop-ready']);
  }
  function pointerDown(event:ReactPointerEvent<HTMLButtonElement>, person:AlbumPerson) {
    if(mode!=='members'||blocked||members.includes(person.id)||members.length>=7||event.button!==0)return;
    const source=event.currentTarget.querySelector('img')?.getBoundingClientRect();if(!source)return;
    suppressClick.current=false;
    const action:Drag={id:person.id,pointerId:event.pointerId,x:event.clientX,y:event.clientY,touch:event.pointerType!=='mouse',active:false,source};
    drag.current=action;const element=event.currentTarget;
    if(action.touch)action.timer=window.setTimeout(()=>startDrag(action,element),380);
  }
  function pointerMove(event:ReactPointerEvent<HTMLButtonElement>) {
    const action=drag.current;if(!action||action.pointerId!==event.pointerId)return;
    if(!action.active){if(Math.hypot(event.clientX-action.x,event.clientY-action.y)>10){clearTimeout(action.timer);if(action.touch)drag.current=null;else startDrag(action,event.currentTarget);}return;}
    event.preventDefault();if(action.ghost)Object.assign(action.ghost.style,{left:`${event.clientX}px`,top:`${event.clientY}px`});
  }
  function pointerEnd(event:ReactPointerEvent<HTMLButtonElement>, cancel=false) {
    const action=drag.current;if(!action||action.pointerId!==event.pointerId)return;
    clearTimeout(action.timer);drag.current=null;action.ghost?.remove();stage.current?.classList.remove(styles['drop-ready']);
    const box=stage.current?.getBoundingClientRect(),bar=root.current?.querySelector('footer')?.getBoundingClientRect();
    const inside=(rect:DOMRect|undefined)=>rect&&event.clientX>=rect.left&&event.clientX<=rect.right&&event.clientY>=rect.top&&event.clientY<=rect.bottom;
    if(action.active&&!cancel&&(inside(box)||inside(bar)))void toggle(action.id,action.source);
    if(action.active)nextFrame(()=>{suppressClick.current=false;});
  }
  const label=mode==='captain'?'Conferma squadra':captainId?'Modifica capitano':'Scegli capitano';
  const title=mode==='captain'?'Scegli il capitano.':'Scegli 7 colleghi.';
  return <div ref={root} className={styles.album} data-team-album="" onKeyDown={event=>{if(event.key==='Escape'&&mode==='captain')go('members',true);}}>
    <TeamFormation stageRef={stage} participants={people} members={members} captainId={captainId} pendingIds={pendingIds} now={now} closesAt={closesAt} backHref={backHref} backDisabled={saving}/>
    <section ref={collection} className={styles.collection} aria-label={title}>
      <div className={styles['collection-heading']}>
        {mode==='captain'&&<button type="button" className={styles['heading-back']} aria-label="Torna alla selezione dei colleghi" onClick={()=>go('members',true)}><Icon name="back"/></button>}
        <h2 tabIndex={-1}>{title}</h2>
      </div>
      <div className={`${styles.roster} ${mode==='captain'?styles['captain-mode']:''}`}>
        {visible.map(person=>{
          const selected=members.includes(person.id),captain=captainId===person.id,syncing=pendingIds.includes(person.id);
          const className=`${styles.person} ${selected?styles.selected:''} ${captain?styles.captain:''}`;
          const content=<><span className={styles.portrait}><Portrait person={person}/><span className={styles['person-marker']} aria-hidden="true">{syncing?<svg className={styles['saving-marker']} viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>:captain?'C':<Icon name={selected?'check':'plus'}/>}</span></span><span className={styles['person-name']}>{person.firstName}<strong>{person.lastName}</strong></span><span className={styles['person-state']}>{syncing?'Salvataggio…':mode==='captain'?(captain?'Capitano':'Nomina capitano'):selected?'In squadra':'Aggiungi'}</span></>;
          return <button key={person.id} type="button" data-team-member={person.id} data-captain={captain} className={className} disabled={blocked||(!selected&&members.length>=7)} aria-pressed={mode==='captain'?captain:selected} aria-label={`${mode==='captain'?(captain?'Capitano attuale:':'Nomina capitano'):selected?'Rimuovi':'Aggiungi'} ${fullName(person)}`} onClick={event=>{if(suppressClick.current){suppressClick.current=false;return;}if(mode==='captain')void choose(person.id);else void toggle(person.id,event.currentTarget.querySelector('img')?.getBoundingClientRect());}} onPointerDown={event=>pointerDown(event,person)} onPointerMove={pointerMove} onPointerUp={event=>pointerEnd(event)} onPointerCancel={event=>pointerEnd(event,true)} onContextMenu={event=>{if(drag.current?.active)event.preventDefault();}}>{content}</button>;
        })}
      </div>
    </section>
    <footer className={styles.commandbar} aria-label="La tua squadra e il capitano"><div className={styles['team-recap']} aria-label={`Squadra di ${members.length} su 7`}><span className={styles['recap-text']}><strong>{members.length}<span>/7</span></strong><span>in squadra</span></span></div><button ref={command} type="button" className={styles['captain-button']} disabled={blocked||saving||(mode==='members'?members.length!==7:mode==='captain'?!complete:false)} onClick={()=>void primary()}>{label}</button></footer>
    <div className={`${styles.feedback} ${feedback?styles.visible:''}`} role="status" aria-live="polite" aria-atomic="true">{feedback}</div>
  </div>;
}
