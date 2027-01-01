import './OfficePolish.css';

// Shared shell for route chunk loading and actual model preparation.
// A bar without a value is indeterminate rather than an invented percentage.
export default function OfficeLoading({ progress=null, embedded=false, onAccessible }) {
 const measurable=Number.isFinite(progress)&&progress>=0&&progress<100;
 const value=measurable?Math.round(progress):undefined;
 return <div className={'office-loading-shell'+(embedded?' office-loading-embedded':'')} aria-label="Loading NeoEvo virtual headquarters">
  <div className="office-loading-card">
   <div className="office-loading-brand"><img src="/favicon.png" width="54" height="54" alt=""/><span>NeoEvo</span></div>
   <h2>Opening your virtual office</h2>
   <div className="office-loading-meter"><progress aria-label="Office asset loading" max={100} value={value}/>{measurable&&<span>{value}%</span>}</div>
   <p role="status">{measurable?'Loading 3D assets…':'Preparing the office…'}</p>
   {onAccessible&&<button className="office-loading-access" type="button" onClick={onAccessible}>Use accessible view</button>}
  </div>
 </div>;
}
