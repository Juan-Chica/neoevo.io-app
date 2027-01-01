// Public entry links map to real locations in the office, not separate pages.
// Keep these stable for links already shared from the previous homepage.
const destinations = {
  services: { view: 'left', section: 'Services' },
  offers: { view: 'left', section: 'Packages' },
  packages: { view: 'left', section: 'Packages' },
  work: { view: 'showroom' },
  about: { view: 'shelf', item: 'logo' },
  contact: { view: 'center', section: 'Contact' },
  booking: { view: 'center', section: 'Booking' },
  dashboard: { view: 'center', section: 'Dashboard' },
  automation: { view: 'right', section: 'Demo' },
  phone: { view: 'phone' },
};
const flatSections={services:'services',offers:'offers',packages:'offers',work:'work',about:'about',contact:'contact',booking:'contact',dashboard:'services',automation:'services',phone:'contact'};
function key(hash=''){return typeof hash==='string'?hash.replace(/^#/,'').toLowerCase():'';}
export function officeDestination(hash){return Object.hasOwn(destinations,key(hash))?destinations[key(hash)]:null;}
export function accessibleSection(hash){return Object.hasOwn(flatSections,key(hash))?flatSections[key(hash)]:null;}

export function wantsAccessibleView(search,stored){
 const mode=new URLSearchParams(search).get('mode');
 return mode==='2d'||(mode!=='3d'&&stored==='2d');
}
export function savedAccessibleView(){
 try{return wantsAccessibleView(window.location.search,sessionStorage.getItem('neoevo-office-view'));}
 catch{return wantsAccessibleView(window.location.search,null);}
}
// Synchronize explicit mode links with the tab preference; preserve all other
// query parameters and hashes. In-place view toggling keeps monitor sessions.
export function rememberOfficeMode(mode){
 try{sessionStorage.setItem('neoevo-office-view',mode);}catch{/* Optional storage. */}
 const url=new URL(window.location.href);
 if(url.searchParams.has('mode')){
  if(mode==='3d')url.searchParams.delete('mode');else url.searchParams.set('mode','2d');
  window.history.replaceState(window.history.state,'',url.pathname+url.search+url.hash);
 }
}
export function clearOfficeEntryHash(){
 if(!officeDestination(window.location.hash))return;
 const url=new URL(window.location.href);url.hash='';
 window.history.replaceState(window.history.state,'',url.pathname+url.search);
}
