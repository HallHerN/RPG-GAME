/**
 * Limiar Assimilação - Default Data Models & Initial State
 * Modeled strictly after Page 1 of the RPG Rulebook PDF.
 */

export const defaultCharacter = {
  id: "char_ryan_default",
  userId: "user_jogador1",
  userName: "Ryan",
  role: "mestre", // default template role

  // Header / Personal Details
  header: {
    characterName: "Ryan",
    bannerUrl: "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80",
    photoUrl: "",
    eventoMarcante: "A grande tormenta de cinzas no solstício.",
    ocupacao: "Vigilante das Sombras",
    geracao: "Primeira Geração",
    propositosPessoais: "Descobrir a origem dos glifos ancestrais e proteger seu clã.",
    propositosColetivos: "Manter a ordem e a harmonia entre as facções do refúgio."
  },

  // Instintos (6 Attributes - Max 5 points each)
  instintos: {
    influencia: 3,
    percepcao: 4,
    potencia: 2,
    reacao: 3,
    resolucao: 2,
    sagacidade: 1
  },

  // Conhecimentos (6 Skills - Max 5 points each)
  conhecimentos: {
    biologia: 0,
    erudicao: 2,
    engenharia: 1,
    geografia: 3,
    medicina: 1,
    seguranca: 2
  },

  // Práticas (6 Skills - Max 5 points each)
  praticas: {
    armas: 4,
    atletismo: 3,
    expressao: 1,
    furtividade: 3,
    manufaturas: 2,
    sobrevivencia: 4
  },

  // Saúde (6 Severity Levels - 10 drops per level)
  saude: {
    saudavel: 0,      // Level 6
    escoriacao: 0,    // Level 5
    laceracao: 0,     // Level 4
    ferimentos: 0,    // Level 3
    debilitacao: 0,   // Level 2
    incapacitacao: 0  // Level 1
  },

  // Determinação & Assimilação (Total = 10)
  determinacaoAssimilacao: {
    determinacao: 5,
    assimilacao: 5
  },

  // Mutações ativas, pressão acumulada e histórico de testes de assimilação
  mutacoes: [],
  pressaoAcumulada: 0,
  testesAssimilacao: [],
  assimilacoes: {
    habilidades: ""
  }
};

export const sampleUsers = [
  {
    id: "user_mestre_diego",
    email: "diegonatan2017@gmail.com",
    name: "Diego (Mestre & Proprietário)",
    role: "mestre",
    characterId: null
  },
  {
    id: "user_jogador_diego",
    email: "diegonatan2019@gmail.com",
    name: "Diego (Jogador)",
    role: "jogador",
    characterId: null
  }
];

export const sampleCharactersList = [];

