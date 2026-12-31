import {useEffect,useRef} from 'react';
export default function OfficeGraphics({quality,onQuality,dpr,reduced,systemReduced,onMotion,view,tourIndex}){
 const details=useRef(null);
 useEffect(()=>{if(details.current)details.current.open=false;},[view,tourIndex]);
 return <details ref={details} className="office-graphics" onKeyDown={event=>{
  if(event.key==='Escape'&&details.current?.open){event.preventDefault();event.stopPropagation();details.current.open=false;details.current.querySelector('summary')?.focus();}
 }}>
  <summary>Graphics <span aria-hidden="true">⌄</span></summary>
  <div className="office-graphics-panel">
   <label htmlFor="office-quality">Render quality</label>
   <select id="office-quality" value={quality} onChange={event=>onQuality(event.target.value)}>
    <option value="auto">Auto (recommended)</option><option value="high">High</option><option value="low">Low</option>
   </select>
   <p>{quality==='auto'?'Auto adjusts resolution for your device.':quality==='high'?'Higher resolution on supported displays.':'Lower GPU workload for smoother navigation.'} Current: {dpr.toFixed(2)}×.</p>
   <label className="office-motion"><input type="checkbox" checked={reduced} disabled={systemReduced} onChange={event=>onMotion(event.target.checked)}/> Reduce motion</label>
   {systemReduced&&<p>Enabled by your device preferences.</p>}
  </div>
 </details>;
}
