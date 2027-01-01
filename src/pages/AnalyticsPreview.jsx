import {Link,Navigate} from 'react-router-dom';
import {AnalyticsReview} from '../Components/analytics/VisitorAnalyticsReport';
import {analytics} from '../Components/analytics/analyticsClient';

export default function AnalyticsPreview(){
  // Only local development and Git branch preview hosts may display this
  // fictional/tab-local review. The production report stays behind login.
  if(analytics.mode!=='preview')return <Navigate to="/login" replace/>;
  return <main className="visitor-preview-page"><div className="visitor-preview-container">
    <header className="visitor-preview-nav"><div><img src="/favicon.png" alt=""/><span>NeoEvo Analytics <small>· Review</small></span></div><Link to="/">← Back to the 3D office</Link></header>
    <AnalyticsReview/>
  </div></main>;
}
