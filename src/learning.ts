import type { Domain, Question } from './data';

export const az104CertificationUrl = 'https://learn.microsoft.com/en-us/credentials/certifications/azure-administrator/';
export const az104StudyGuideUrl = 'https://learn.microsoft.com/en-us/credentials/certifications/resources/study-guides/az-104';

const domainResources: Record<Domain, { objective: string; weight: string }> = {
  'Identity & governance': {
    objective: 'Manage Azure identities and governance',
    weight: '20–25%',
  },
  Storage: {
    objective: 'Implement and manage storage',
    weight: '15–20%',
  },
  Compute: {
    objective: 'Deploy and manage Azure compute resources',
    weight: '20–25%',
  },
  Networking: {
    objective: 'Implement and manage virtual networking',
    weight: '15–20%',
  },
  Monitor: {
    objective: 'Monitor and maintain Azure resources',
    weight: '10–15%',
  },
};

export function getAz104Resource(question: Question) {
  const resource = domainResources[question.domain];
  return {
    ...resource,
    url: az104StudyGuideUrl,
    topicSearchUrl: `https://learn.microsoft.com/en-us/search/?terms=${encodeURIComponent(question.learn.replace('Microsoft Learn: ', ''))}`,
  };
}
