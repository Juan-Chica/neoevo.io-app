import { useProgress } from '@react-three/drei';
import OfficeLoading from './OfficeLoading';
export default function OfficeLoadingProgress(){
 const progress=useProgress(s=>s.active&&s.total>0?s.progress:null);
 return <OfficeLoading embedded progress={progress}/>;
}
