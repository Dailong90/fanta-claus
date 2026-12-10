import type { ComponentPropsWithoutRef } from 'react';
import { AlbumIcon, AlbumPortrait, type AlbumPerson } from './TeamFormation';
import styles from './TeamAlbum.module.css';

type Base={person:AlbumPerson;selected:boolean;captain?:boolean;pending?:boolean;stateLabel:string};
type Props=Base&(
  {buttonProps:Omit<ComponentPropsWithoutRef<'button'>,'children'|'className'|'type'>;radioProps?:never}
  |{radioProps:Omit<ComponentPropsWithoutRef<'input'>,'children'|'className'|'type'|'checked'|'aria-label'>;buttonProps?:never}
);
export default function AlbumMemberCard({person,selected,captain=false,pending=false,stateLabel,buttonProps,radioProps}:Props) {
  const className=`${styles.person} ${selected?styles.selected:''} ${captain?styles.captain:''}`;
  const content=<>
    <span className={styles.portrait}><AlbumPortrait person={person}/><span className={styles['person-marker']} aria-hidden="true">{pending?<svg className={styles['saving-marker']} viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/></svg>:captain?'C':<AlbumIcon name={selected?'check':'plus'}/>}</span></span>
    <span className={styles['person-name']}>{person.firstName}<strong>{person.lastName}</strong></span>
    <span className={styles['person-state']} aria-hidden={radioProps?true:undefined}>{stateLabel}</span>
  </>;
  return radioProps?<label className={className}>
    <input {...radioProps} className={styles['person-radio']} type="radio" checked={selected} aria-label={`${person.firstName} ${person.lastName}`}/>{content}
  </label>:<button {...buttonProps} type="button" className={className} data-team-member={person.id} data-captain={captain}>{content}</button>;
}
