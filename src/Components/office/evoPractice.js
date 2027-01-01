import { validateEvoReply } from './evoProtocol.js';

// Explicitly labeled practice mode. No model, API, or network calls are made.
const answers={
  websites:{
    en:'For a business that wants more inquiries, I’d suggest a modern mobile-friendly website with service pages and a clear contact or estimate form. You can explore our website services and see the available packages.',
    es:'Para un negocio que quiere recibir más consultas, sugeriría un sitio web moderno adaptable a móviles con páginas de servicios y un formulario de contacto o de presupuesto. Puedes explorar nuestros servicios web y paquetes.',
    actions:['websites','packages']},
  systems:{
    en:'A business system can help organize leads, inventory, customer requests and daily workflows. Our center monitor contains a sample dashboard that shows how these tools fit together.',
    es:'Un sistema empresarial puede ayudarte a organizar clientes potenciales, inventario, solicitudes y tareas diarias. El monitor central tiene un panel de ejemplo que muestra cómo funcionan estas herramientas.',
    actions:['systems','booking']},
  automation:{
    en:'Automation may help handle incoming inquiries and routine follow-ups. Try our fictional automation demo to see how a sample conversation can produce a record in the business dashboard.',
    es:'La automatización puede ayudar con consultas y seguimientos rutinarios. Prueba nuestra demostración ficticia para ver cómo una conversación de ejemplo genera un registro en el panel de negocios.',
    actions:['automation','systems']},
  packages:{
    en:'Starter focuses on a professional website and lead contact setup. Pro adds dashboard and inventory workflows; Premium adds chat, reservation/payment and automation readiness. Pricing depends on your needs, so a consultation is the best way to get a quote.',
    es:'Starter se centra en un sitio profesional y formularios de contacto. Pro agrega paneles e inventario; Premium añade chat, reservas/pagos y preparación para automatización. El precio depende de tus necesidades; una consulta permite solicitar una cotización.',
    actions:['packages','booking']},
  portfolio:{
    en:'Our lounge showcases Next Level Paintwork, a painting company website, and NevoDrive, an automotive dealership demonstration. You can explore both and see how different businesses can use NeoEvo systems.',
    es:'En nuestra sala encontrarás Next Level Paintwork, un sitio para una empresa de pintura, y NevoDrive, una demostración para concesionarios. Explora ambos proyectos para ver cómo se pueden utilizar los sistemas de NeoEvo.',
    actions:['portfolio','booking']},
  painting:{
    en:'For a painting company, I’d recommend a website with service pages, a before-and-after gallery and an estimate request form. Our Next Level Paintwork project demonstrates this approach. We can discuss a solution tailored to your business.',
    es:'Para una empresa de pintura, recomendaría un sitio con páginas de servicios, galería del antes y después y formulario de presupuesto. Nuestro proyecto Next Level Paintwork demuestra este enfoque. Podemos conversar sobre una solución para tu negocio.',
    actions:['portfolio','booking']},
  dealer:{
    en:'For a dealership, an inventory-focused website and a lead-management dashboard may be useful. NevoDrive is our dealership demonstration, designed to show vehicle listings and inquiry interfaces.',
    es:'Para un concesionario, puede ser útil un sitio centrado en inventario y un panel para gestionar clientes potenciales. NevoDrive es nuestra demostración para concesionarios con listados de vehículos e interfaces de consulta.',
    actions:['portfolio','systems']},
  booking:{
    en:'I can guide you to the consultation calendar on the center monitor. Choose an available service and time, then confirm the booking yourself. Nothing is booked in this chat.',
    es:'Puedo guiarte al calendario de consultas del monitor central. Escoge un servicio y horario disponible y confirma tú mismo la cita. No se reserva nada en este chat.',
    actions:['booking']},
  contact:{
    en:'You can send NeoEvo a message through the center monitor or visit the office phone. Please keep personal contact details out of this chat and enter them only in the contact form if you choose to send a request.',
    es:'Puedes enviar un mensaje a NeoEvo desde el monitor central o visitar el teléfono. No compartas datos personales en este chat; usa el formulario de contacto si decides enviar una solicitud.',
    actions:['contact','phone']},
  about:{
    en:'NeoEvo builds websites, business systems and automation for growing businesses. Our interactive shelf introduces the company and our approach to digital systems.',
    es:'NeoEvo crea sitios web, sistemas empresariales y automatización para negocios en crecimiento. Nuestra estantería interactiva presenta la empresa y nuestro enfoque.',
    actions:['about','websites']},
  welcome:{
    en:'I can help you explore websites, dashboards, automation, our portfolio and consultation booking. Tell me what kind of business you have or what you’d like to improve.',
    es:'Puedo ayudarte a explorar sitios web, paneles, automatización, nuestro portafolio y consultas. Cuéntame qué tipo de negocio tienes o qué quieres mejorar.',
    actions:['websites','booking']},
  unknown:{
    en:'I can help with NeoEvo’s public services and office navigation. Tell me whether you need a website, business software, automation, or a consultation. This practice mode has a limited set of example responses.',
    es:'Puedo ayudarte con los servicios públicos de NeoEvo y la navegación de la oficina. Dime si necesitas un sitio web, software empresarial, automatización o una consulta. Este modo de práctica tiene respuestas de ejemplo limitadas.',
    actions:['booking','websites']},
};
function topicFor(text){
  const q=text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  if(/\b(price|cost|pricing|package|packages|quote|budget|precio|precios|costo|cuanto|cotizacion|paquete)\b/.test(q))return 'packages';
  if(/\b(book|booking|appointment|consultation|schedule|agenda|cita|consulta|reservar|reserva)\b/.test(q))return 'booking';
  if(/\b(call|phone|email|contact|message|llamar|telefono|mensaje|contacto|correo)\b/.test(q))return 'contact';
  if(/\b(paint|painting|painter|paintwork|pintura|pintor)\b/.test(q))return 'painting';
  if(/\b(dealer|dealership|automotive|car dealer|concesionario|automotriz)\b/.test(q))return 'dealer';
  if(/\b(automation|automate|chatbot|automations|ai|automatizacion|automatizar|ia)\b/.test(q))return 'automation';
  if(/\b(dashboard|inventory|crm|workflow|systems|system|panel|inventario|sistema|sistemas)\b/.test(q))return 'systems';
  if(/\b(portfolio|projects|showroom|work|example|proyectos|portafolio|ejemplos|trabajos)\b/.test(q))return 'portfolio';
  if(/\b(website|websites|web|site|landing|customers|clients|leads|sitio|pagina|clientes|negocio)\b/.test(q))return 'websites';
  if(/\b(about|neoevo|company|empresa|quienes|quien)\b/.test(q))return 'about';
  if(/^(hi|hello|hey|hola|buenas|buenos dias|thank you|thanks|gracias)[!.\s]*$/.test(q.trim()))return 'welcome';
  return 'unknown';
}
export function practiceReply(messages,preferredLanguage){
  const latest=messages.at(-1)?.text||'';
  const language=/\b(hola|quiero|necesito|puedes|negocio|sitio|cuanto|cuánto|precio|empresa|gracias|como|cómo|cita|ayuda|clientes)\b/i.test(latest)?'es':preferredLanguage;
  let topic=topicFor(latest);
  // A few honest follow-up examples anchored to the preceding visitor question.
  if((topic==='unknown'||topic==='about')&&/\b(that|it|this|more|eso|esto|mas|más)\b/i.test(latest)){
    const previous=messages.slice(0,-1).reverse().find(message=>message.role==='user');
    if(previous)topic=topicFor(previous.text);
  }
  const item=answers[topic]||answers.unknown;
  return validateEvoReply({text:item[language],language,actions:item.actions});
}
