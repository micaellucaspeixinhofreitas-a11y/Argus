// Configuração de uma prospecção: vazia e a partir de uma busca salva
export const emptyConfig = () => ({
  segments: [],
  country: 'BR',
  locality: '',
  radiusKm: 2,
  maxResults: 100,
  areas: [],
  qualification: { enabled: false, criteria: ['has_phone', 'no_website'], minScore: 100 },
})

// Converte a configuração salva no servidor para o formato da tela de prospecção
export const toDraft = c => ({
  ...emptyConfig(),
  segments: c.segments || [],
  country: c.country || 'BR',
  locality: c.locality || '',
  radiusKm: c.radiusKm || 2,
  maxResults: c.maxResults || 100,
  areas: (c.areas || []).map(a => ({ lat: a.lat, lng: a.lng, radiusKm: a.radiusKm, label: a.label })),
  qualification: {
    enabled: (c.qualification?.criteria || []).length > 0,
    criteria: c.qualification?.criteria?.length ? c.qualification.criteria : ['has_phone', 'no_website'],
    minScore: c.qualification?.minScore || 100,
  },
})
