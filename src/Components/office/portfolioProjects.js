import paintworkSmall from '../../assets/office-portfolio/paintwork-480.webp?no-inline';
import paintworkLarge from '../../assets/office-portfolio/paintwork-960.webp?no-inline';
import nevodriveSmall from '../../assets/office-portfolio/nevodrive-480.webp?no-inline';
import nevodriveLarge from '../../assets/office-portfolio/nevodrive-960.webp?no-inline';
export const portfolioProjects = [
  {
    id: 'paintwork',
    title: 'Next Level Paintwork',
    type: 'Client project',
    description: 'Website for a Greenville-area residential and commercial painting company.',
    services: ['Service pages', 'Before-and-after project gallery', 'Estimate request interface'],
    small: paintworkSmall,
    large: paintworkLarge,
    alt: 'Next Level Paintwork homepage with a painting project photo and estimate and gallery options',
    url: 'https://next-level-paintwork.vercel.app/',
    linkLabel: 'Visit the Paintwork website',
  },
  {
    id: 'nevodrive',
    title: 'NevoDrive',
    type: 'Dealership demonstration',
    description: 'Automotive storefront demonstrating how shoppers browse a dealer website.',
    services: ['Inventory listings', 'Vehicle detail pages', 'Financing and contact interfaces'],
    small: nevodriveSmall,
    large: nevodriveLarge,
    alt: 'NevoDrive dealership demo homepage with a showroom and featured vehicle listings',
    url: 'https://www.nevodrive.com/',
    linkLabel: 'Open the NevoDrive demo',
  },
];
