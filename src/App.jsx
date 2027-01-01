import { BrowserRouter, Routes, Route, Navigate, Link, useLocation, useNavigate } from "react-router-dom";
import { lazy, Suspense, useEffect } from "react";
import OfficeLoading from "./Components/office/OfficeLoading";
import {rememberOfficeMode} from "./Components/office/officeHomeRoute";

// Keep administrative, booking and accessible-site code out of the primary 3D
// homepage bundle. The office and each existing route still load on demand.
const Office = lazy(() => import("./pages/OfficeEntry"));
const AccessibleHome = lazy(() => import("./pages/Home"));
const Book = lazy(() => import("./pages/Book"));
const Login = lazy(() => import("./pages/Login"));
const ProtectedRoute = lazy(() => import("./Components/ProtectedRoute"));
const DashboardLayout = lazy(() => import("./layouts/DashboardLayout"));
const DashboardHome = lazy(() => import("./pages/Dashboard/DashboardHome"));
const Bookings = lazy(() => import("./pages/Dashboard/Bookings"));
const Services = lazy(() => import("./pages/Dashboard/Services"));
const Availability = lazy(() => import("./pages/Dashboard/Availability"));
const Settings = lazy(() => import("./pages/Dashboard/settings"));
const Clients = lazy(() => import("./pages/Dashboard/Clients"));
const Analytics = lazy(() => import("./pages/Dashboard/Analytics"));
const AnalyticsPreview = lazy(() => import("./pages/AnalyticsPreview"));
const Projects = lazy(() => import("./pages/Dashboard/Projects"));
const Notes = lazy(() => import("./pages/Dashboard/Notes"));
const Files = lazy(() => import("./pages/Dashboard/Files"));
const ClientDetail = lazy(() => import("./pages/Dashboard/ClientDetail"));
const Tasks = lazy(() => import("./pages/Dashboard/Tasks"));
const Kanban = lazy(() => import("./pages/Dashboard/Kanban"));
const Calendar = lazy(() => import("./pages/Dashboard/Calendar"));

function OfficeRoute(){
  const navigate=useNavigate();
  const {hash}=useLocation();
  return <Suspense fallback={<OfficeLoading onAccessible={()=>navigate('/accessible'+hash)}/>}><Office/></Suspense>;
}
function OfficeAlias({ destination }){
  const {search,hash}=useLocation();
  return <Navigate to={{pathname:"/",search,hash:destination||hash}} replace/>;
}
function AccessibleRoute(){
  useEffect(()=>rememberOfficeMode('2d'),[]);
  return <AccessibleHome/>;
}
function RouteMetadata(){
  const {pathname}=useLocation();
  useEffect(()=>{
    const privateRoute=pathname==='/login'||pathname==='/analytics-preview'||pathname.startsWith('/dashboard');
    const title=pathname==='/analytics-preview'?'NeoEvo Visitor Analytics — Review':pathname==='/book'?'Book a Consultation | NeoEvo':pathname==='/login'?'Client Portal | NeoEvo':pathname.startsWith('/dashboard')?'NeoEvo Dashboard':'NeoEvo | Digital Systems for Growing Businesses';
    document.title=title;
    const canonical=document.querySelector('link[rel="canonical"]');
    if(canonical)canonical.href='https://neoevo.io'+(pathname==='/book'?'/book':'/');
    const robots=document.querySelector('meta[name="robots"]');
    if(robots)robots.content=privateRoute?'noindex, nofollow':'index, follow';
  },[pathname]);
  return null;
}
function PageLoading(){
  return <main className="min-h-screen grid place-items-center bg-[#08121a] text-[#e7f1f6]"><p role="status">Loading NeoEvo…</p></main>;
}
function NotFound(){
  return <main className="min-h-screen grid place-content-center gap-4 bg-[#08121a] p-8 text-white"><h1 className="text-3xl font-bold">Page not found</h1><p>Visit our virtual headquarters to explore NeoEvo.</p><Link className="text-[#8bd5e5] underline" to="/">Enter the 3D office</Link></main>;
}
export default function App() {
  return (
    <BrowserRouter>
      <RouteMetadata/>
      <Suspense fallback={<PageLoading/>}>
        <Routes>
          <Route path="/" element={<OfficeRoute/>}/>
          <Route path="/office" element={<OfficeAlias/>}/>
          <Route path="/accessible" element={<AccessibleRoute/>}/>
          <Route path="/services" element={<OfficeAlias destination="#services"/>}/>
          <Route path="/offers" element={<OfficeAlias destination="#offers"/>}/>
          <Route path="/work" element={<OfficeAlias destination="#work"/>}/>
          <Route path="/projects" element={<OfficeAlias destination="#work"/>}/>
          <Route path="/about" element={<OfficeAlias destination="#about"/>}/>
          <Route path="/contact" element={<OfficeAlias destination="#contact"/>}/>
          <Route path="/book" element={<Book/>}/>
          <Route path="/login" element={<Login/>}/>
          <Route path="/analytics-preview" element={<AnalyticsPreview/>}/>
          <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout/></ProtectedRoute>}>
            <Route index element={<DashboardHome/>}/>
            <Route path="bookings" element={<Bookings/>}/>
            <Route path="services" element={<Services/>}/>
            <Route path="availability" element={<Availability/>}/>
            <Route path="settings" element={<Settings/>}/>
            <Route path="clients" element={<Clients/>}/>
            <Route path="analytics" element={<Analytics/>}/>
            <Route path="projects" element={<Projects/>}/>
            <Route path="notes" element={<Notes/>}/>
            <Route path="files" element={<Files/>}/>
            <Route path="clients/:email" element={<ClientDetail/>}/>
            <Route path="tasks" element={<Tasks/>}/>
            <Route path="kanban" element={<Kanban/>}/>
            <Route path="calendar" element={<Calendar/>}/>
          </Route>
          <Route path="*" element={<NotFound/>}/>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
