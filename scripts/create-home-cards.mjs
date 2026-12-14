// Static illustration using the original portraits and TeamFormation card geometry.
// The --team variant adds fictional names; the original Secret Santa illustration stays separate.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import sharp from 'sharp';

const root=resolve(import.meta.dirname,'..');
const withNames=process.argv.includes('--team');
const cards=[
  {avatar:'009-santa-claus.png',name:'Marco',x:210,y:56.56,scale:1.05,tilt:-2,captain:true},
  {avatar:'002-reindeer.png',name:'Paolo',x:75.6,y:60.6,scale:.82,tilt:-8},
  {avatar:'036-elf-2.png',name:'Sara',x:344.4,y:60.6,scale:.82,tilt:8},
  {avatar:'006-girl-1.png',name:'Anna',x:50.4,y:157.56,scale:.78,tilt:-7},
  {avatar:'013-snowman.png',name:'Bruno',x:155.4,y:157.56,scale:.78,tilt:3},
  {avatar:'001-grandmother.png',name:'Elena',x:264.6,y:157.56,scale:.78,tilt:-3},
  {avatar:'021-gingerbread-man.png',name:'Aldo',x:369.6,y:157.56,scale:.78,tilt:7},
];
const embedded=await Promise.all(cards.map(async card=>({...card,image:(await readFile(resolve(root,'public/assets/avatars',card.avatar))).toString('base64')})));
function render(card){
  const c=card.captain,w=c?78:68,h=c?90:78,iw=c?84:72,ih=c?94:82;
  const frame=`M${-w/2+36},0H${w/2-36}Q${w/2},0 ${w/2},36V${h-14}Q${w/2},${h} ${w/2-14},${h}H${-w/2+14}Q${-w/2},${h} ${-w/2},${h-14}V36Q${-w/2},0 ${-w/2+36},0Z`;
  return `<g transform="translate(${card.x} ${card.y}) rotate(${card.tilt}) scale(${card.scale})"><g transform="translate(0 ${-(h+18)/2})" filter="url(#shadow)">
    ${c?`<path d="${frame}" fill="none" stroke="#e6ad19" stroke-width="8" transform="rotate(-2 0 ${h/2})"/>`:''}
    <path d="${frame}" fill="${c?'#facc15':'#ffedc7'}" stroke="${c?'#ffe888':'#fff9eb'}" stroke-width="4" transform="rotate(-2 0 ${h/2})"/>
    <image href="data:image/png;base64,${card.image}" x="${-iw/2}" y="${h-ih-2}" width="${iw}" height="${ih}" transform="rotate(-2 0 ${h/2})"/>
    <path d="M-24,${h-3}H24V${h+8}Q24,${h+15} 17,${h+15}H-17Q-24,${h+15} -24,${h+8}Z" fill="${c?'#ffe888':'#fff9eb'}"/>
    ${withNames?`<text x="0" y="${h+9}" text-anchor="middle" font-family="Arial,sans-serif" font-size="10" font-weight="900" fill="${c?'#6b391c':'#773027'}">${card.name}</text>`:''}
    ${c?`<circle cx="35" cy="${h-4}" r="12" fill="#166534" stroke="#ffe888" stroke-width="2"/><text x="35" y="${h+.5}" text-anchor="middle" font-family="Arial,sans-serif" font-size="12" font-weight="900" fill="#facc15">C</text>`:''}
  </g></g>`;
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1100" height="540" viewBox="0 0 440 216">
  <defs><filter id="shadow" x="-50%" y="-50%" width="200%" height="220%"><feDropShadow dx="0" dy="10" stdDeviation="4" flood-color="#6b091d" flood-opacity=".21"/></filter></defs>
  <g transform="translate(35 20) scale(.88)">
    <ellipse cx="210" cy="138" rx="201" ry="33" transform="rotate(-8 210 138)" fill="none" stroke="#ef7c6b" stroke-width="1"/>
    <ellipse cx="210" cy="153" rx="168" ry="33" transform="rotate(8 210 153)" fill="none" stroke="#e35f58" stroke-width="1"/>
    ${[...embedded.slice(3),...embedded.slice(1,3),embedded[0]].map(render).join('')}
    <g fill="none" stroke="#facc15" stroke-width="1.5"><path d="M364 7c0 6-4 10-10 10 6 0 10 4 10 10 0-6 4-10 10-10-6 0-10-4-10-10Z"/><path d="M29 97c0 3-2 5-5 5 3 0 5 2 5 5 0-3 2-5 5-5-3 0-5-2-5-5Z"/></g>
  </g>
</svg>`;
await mkdir(resolve(root,'.local/home-cards'),{recursive:true});
await writeFile(resolve(root,withNames?'.local/home-cards/reference-team.svg':'.local/home-cards/reference.svg'),svg);
const output=resolve(root,withNames?'public/assets/illustrations/home-team-cards.webp':'public/assets/illustrations/home-cards.webp');
await sharp(Buffer.from(svg)).webp({quality:92,alphaQuality:100}).toFile(output);
console.log(output);
