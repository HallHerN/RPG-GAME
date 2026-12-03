/**
 * Limiar Assimilação - Catálogo Completo de Mutações e Mecânica de Testes
 * Baseado no Livro de Regras Oficial (Capítulos 1 e 4: pp. 43-52, 71, 122-174).
 *
 * Símbolos:
 * - A: Sucesso (Copas ♥ / F - Evolutivas)
 * - B: Adaptação (Ouros ♦ / G - Adaptativas)
 * - C: Pressão (Espadas ♠ / H - Inoportunas)
 * - Paus ♣ / I: Singulares (Biomas)
 */

export const D10_FACES = {
  1: { simbolos: '', label: '-', a: 0, b: 0, c: 0 },
  2: { simbolos: '', label: '-', a: 0, b: 0, c: 0 },
  3: { simbolos: 'C', label: 'C', a: 0, b: 0, c: 1 },
  4: { simbolos: 'C', label: 'C', a: 0, b: 0, c: 1 },
  5: { simbolos: 'BC', label: 'B C', a: 0, b: 1, c: 1 },
  6: { simbolos: 'A', label: 'A', a: 1, b: 0, c: 0 },
  7: { simbolos: 'AA', label: 'A A', a: 2, b: 0, c: 0 },
  8: { simbolos: 'AB', label: 'A B', a: 1, b: 1, c: 0 },
  9: { simbolos: 'ABC', label: 'A B C', a: 1, b: 1, c: 1 },
  10: { simbolos: 'AAC', label: 'A A C', a: 2, b: 0, c: 1 }
};

export const D12_FACES = {
  1: { simbolos: '', label: '-', a: 0, b: 0, c: 0 },
  2: { simbolos: '', label: '-', a: 0, b: 0, c: 0 },
  3: { simbolos: 'C', label: 'C', a: 0, b: 0, c: 1 },
  4: { simbolos: 'C', label: 'C', a: 0, b: 0, c: 1 },
  5: { simbolos: 'BC', label: 'B C', a: 0, b: 1, c: 1 },
  6: { simbolos: 'A', label: 'A', a: 1, b: 0, c: 0 },
  7: { simbolos: 'AA', label: 'A A', a: 2, b: 0, c: 0 },
  8: { simbolos: 'AB', label: 'A B', a: 1, b: 1, c: 0 },
  9: { simbolos: 'ABC', label: 'A B C', a: 1, b: 1, c: 1 },
  10: { simbolos: 'AAC', label: 'A A C', a: 2, b: 0, c: 1 },
  11: { simbolos: 'ABBC', label: 'A B B C', a: 1, b: 2, c: 1 },
  12: { simbolos: 'CC', label: 'C C', a: 0, b: 0, c: 2 }
};

/**
 * Realiza uma rolagem aleatória de 1 dado especial.
 * @param {'d10'|'d12'} dieType 
 */
export function rollSingleDie(dieType) {
  if (dieType === 'd10') {
    const face = Math.floor(Math.random() * 10) + 1;
    return { dieType: 'd10', face, ...D10_FACES[face] };
  } else {
    const face = Math.floor(Math.random() * 12) + 1;
    return { dieType: 'd12', face, ...D12_FACES[face] };
  }
}

/**
 * Realiza o Teste de Assimilação oficial:
 * Fórmula: 1 d10 + E d12 (onde E é o novo nível de Assimilação).
 * Regra: Todos os dados rolados são mantidos (não é rola-e-mantém).
 * @param {number} nivelAssimilacao - Nível atual ou novo de Assimilação (1 a 10)
 */
export function rollTesteAssimilacao(nivelAssimilacao = 1) {
  const assLevel = Math.max(0, Math.min(10, Number(nivelAssimilacao) || 1));
  const d10Result = rollSingleDie('d10');
  const d12Results = [];

  for (let i = 0; i < assLevel; i++) {
    d12Results.push(rollSingleDie('d12'));
  }

  let totalA = d10Result.a;
  let totalB = d10Result.b;
  let totalC = d10Result.c;

  for (const d of d12Results) {
    totalA += d.a;
    totalB += d.b;
    totalC += d.c;
  }

  return {
    nivelAssimilacao: assLevel,
    timestamp: new Date().toISOString(),
    d10: d10Result,
    d12s: d12Results,
    totals: {
      A: totalA,
      B: totalB,
      C: totalC
    }
  };
}

/**
 * Calcula a pressão acumulada C e checa se atingiu o Limiar Crítico (10 C).
 * @param {object} character - Objeto do personagem
 * @param {number|null} pressaoAtualRoll - Sobrescrita opcional dos pontos de C dos testes
 */
export function calculateTotalPressao(character, pressaoAtualRoll = null) {
  let pressaoMutacoes = 0;
  if (Array.isArray(character?.mutacoes)) {
    for (const m of character.mutacoes) {
      if (m.categoria === 'Inoportunas' && !m.neutralizada) {
        pressaoMutacoes += Number(m.pressao || m.custoSimbolos?.C || 1);
      }
    }
  }

  const pressaoTestes = pressaoAtualRoll !== null && pressaoAtualRoll !== undefined
    ? Math.max(0, Number(pressaoAtualRoll) || 0)
    : Math.max(0, Number(character?.pressaoAcumulada) || 0);

  const totalC = pressaoMutacoes + pressaoTestes;
  const sucumbiu = totalC >= 10;

  return {
    pressaoMutacoes,
    pressaoTestes,
    pressaoAtualRoll: pressaoTestes,
    totalC,
    limite: 10,
    sucumbiu,
    restante: Math.max(0, 10 - totalC)
  };
}

/**
 * Catálogo completo com as 52 cartas oficiais de Assimilação RPG.
 */
export const MUTACOES_CATALOG = [
  {
    "id": "copas_a",
    "nome": "Sensitiva",
    "carta": "Ás de Copas",
    "valor": "A",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "Oa fectadoa\\esenvolve uma percepo intui tiva para criaturas assimiladas e eventos futuros, navegando pelas tenss do ambiente usando o sexto sentido.",
    "habilidades": [
      {
        "id": "copas_a_1",
        "nome": "Sensibilidade",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Gasta um para sentir a presena de criaturas assimiladas em at0 metros pelo restante da cena."
      },
      {
        "id": "copas_a_2",
        "nome": "Conscincia Mantenha um",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "dado adicional sempre que oa\\ Infectadoa realizar um teste que inclua Percepo."
      },
      {
        "id": "copas_a_3",
        "nome": "Discernimento Adicione à",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "face de um dado mantido que jenha pelo menos em testes de Ao do\\(a Infectado\\(a."
      },
      {
        "id": "copas_a_4",
        "nome": "Prescncia",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "No comeo da sesso, o(a) Jogador(a)ola dois da dos do tipo que escolher, anotando o resultado para substitu-los por quaisquer dados do mesmo tipo rolados posteriormente por qualquer pessoa ao lon go da sesso de jogo, incluindo oa\\ssimiladora, uma vez cada dado."
      },
      {
        "id": "copas_a_5",
        "nome": "Complicar",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Sempre que algum realizar um teste na presena doa fectadoa, você pode gastar um para escolher um dado para ser rolado novamente, subs tituindo o resultado anterior."
      },
      {
        "id": "copas_a_6",
        "nome": "Vidncia",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Oa\\ Infectadoa\\ conse gue prever Crises \\(pág. . No momento em que seria ativada, oa\\ssi miladora\\dia o seu efeito em at4 horas, dando oportunidade para o(a) Infectado(a) adotar contramedidas efetivas que possam cancel-la antes que acontea."
      }
    ]
  },
  {
    "id": "copas_2",
    "nome": "Reativa",
    "carta": "2 de Copas",
    "valor": "2",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "Os reexos do(a) Infectado(a)se tornam cada vez mais precisos, reagindo de forma instintiva e asser tiva a perigos ou situs inusitadas.",
    "habilidades": [
      {
        "id": "copas_2_1",
        "nome": "Ligeiro Recebe um ponto em",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Reao - pode ultrapassar o limite mximo."
      },
      {
        "id": "copas_2_2",
        "nome": "Rpido Sempre que",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Reo, você pode usar um para adicionar ao resultado."
      },
      {
        "id": "copas_2_3",
        "nome": "Preciso Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Reao , anule no resultado."
      },
      {
        "id": "copas_2_4",
        "nome": "Algero",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , substitua qualquer quantidade de por no resultado."
      },
      {
        "id": "copas_2_5",
        "nome": "Avanço 5",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "bil: Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , vocdiciona um ao resul tado. Pode ser ativado em conjunto com Rido acumulando os efeitos."
      },
      {
        "id": "copas_2_6",
        "nome": "Celeridade",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , substitua todos os por pilha de dados."
      }
    ]
  },
  {
    "id": "copas_3",
    "nome": "Sensorial",
    "carta": "3 de Copas",
    "valor": "3",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "Os sentidos do(a) Infectado(a)tingem nveis extraordinrios, captando detalhes sutis com preciso.",
    "habilidades": [
      {
        "id": "copas_3_1",
        "nome": "Perceptivo",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Recebe um ponto em Percep pode ultrapassar o limite mximo."
      },
      {
        "id": "copas_3_2",
        "nome": "Alerta Sempre que",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Percep , você pode usar um para adicionar ao resultado."
      },
      {
        "id": "copas_3_3",
        "nome": "Detalhista Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Percep , anule no resultado."
      },
      {
        "id": "copas_3_4",
        "nome": "Meticuloso",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , substitua qualquer quantidade de por no resultado."
      },
      {
        "id": "copas_3_5",
        "nome": "Arguto",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , vocadiciona ao resultado. Po de ser ativado com Alerta , acumulando os efeitos."
      },
      {
        "id": "copas_3_6",
        "nome": "Intuitivo",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , substitua todos os por pilha de dados. 127 F - A e A C E 3+ B A E 5+ A - , E 7+ 6 1 na F A e A C E 3+ B A E 5+ A - E 7+ 6 1 na"
      }
    ]
  },
  {
    "id": "copas_4",
    "nome": "Vigorosa",
    "carta": "4 de Copas",
    "valor": "4",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A resilincia fsica e mental doa fectadoa reforada. Corpo e mente so capazes de resistir a presss e traumas.",
    "habilidades": [
      {
        "id": "copas_4_1",
        "nome": "Resoluto",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Recebe um ponto em Resoluo - pode ultrapassar o limite mximo."
      },
      {
        "id": "copas_4_2",
        "nome": "Resistente Sempre que",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Resoluo , vocpode usar um para adicionar ao resultado."
      },
      {
        "id": "copas_4_3",
        "nome": "Firme Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Resoluo , anule no resultado."
      },
      {
        "id": "copas_4_4",
        "nome": "Vigoroso",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Resoluo , você pode substituir qualquer nmero de no resultado por"
      },
      {
        "id": "copas_4_5",
        "nome": "Persistente",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que in clua Resoluo , adicione ao resultado. Pode ser ativado em conjunto com Resistente , acumulando os efeitos."
      },
      {
        "id": "copas_4_6",
        "nome": "Inabalvel",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Resoluo , substitua todos os por pilha de dados."
      }
    ]
  },
  {
    "id": "copas_5",
    "nome": "Persuasiva",
    "carta": "5 de Copas",
    "valor": "5",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "O carisma e a inuncia do(a) Infectado(a) ampliam de forma sensvel, facilitando a comu nico e o convencimento, alm de ampliar seu magnetismo e sua autoridade.",
    "habilidades": [
      {
        "id": "copas_5_1",
        "nome": "Influente",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Recebe um ponto em Inuncia - pode ultrapassar o limite mximo."
      },
      {
        "id": "copas_5_2",
        "nome": "Persuasivo Sempre que",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Inuncia , você pode usar um para adicionar ao resultado."
      },
      {
        "id": "copas_5_3",
        "nome": "Convincente Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Inuncia , anule no resultado."
      },
      {
        "id": "copas_5_4",
        "nome": "Magntico",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Inuncia, você pode substituir qualquer nmero de no resultado por"
      },
      {
        "id": "copas_5_5",
        "nome": "Carismtico",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que in clua Inuncia , adicione ao resultado. Pode ser ativado com Persuasivo , acumulando os efeitos."
      },
      {
        "id": "copas_5_6",
        "nome": "Majestoso",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Inuncia , substitua todos os por pilha de dados."
      }
    ]
  },
  {
    "id": "copas_6",
    "nome": "Brutal",
    "carta": "6 de Copas",
    "valor": "6",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A capacidade do(a) Infectado(a)m empregar fora bruta e gerar acelero é aumentada, alcanando proeza fsica sobre-humana.",
    "habilidades": [
      {
        "id": "copas_6_1",
        "nome": "Forte Recebe um ponto em",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Potncia - pode ultrapassar o limite mximo. 128 F A e A C E 3+ B A . E 5+ A E 7+ 6 1 na F - A e A C E 3+ B A . E 5+ A E 7+ 6 1 na F A"
      },
      {
        "id": "copas_6_2",
        "nome": "Robusto Sempre que",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Potcia , vocpode usar um para adicionar ao resultado."
      },
      {
        "id": "copas_6_3",
        "nome": "Pujante Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Potncia , anule no resultado."
      },
      {
        "id": "copas_6_4",
        "nome": "Potente",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , você pode substituir qualquer nmero de no resultado por"
      },
      {
        "id": "copas_6_5",
        "nome": "Agressivo",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , adicione ao resultado. Pode ser ativado em conjunto com Robusto acumulando os efeitos."
      },
      {
        "id": "copas_6_6",
        "nome": "Devastador",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , substitua todos os por pilha de dados."
      }
    ]
  },
  {
    "id": "copas_7",
    "nome": "Perspicaz",
    "carta": "7 de Copas",
    "valor": "7",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "O raciocnio e a cognio do(a) Infectado(a)o aprimorados, despertando sua genialidade, revelan do conexs ocultas, padrs complexos e solus brilhantes em meio ao caos.",
    "habilidades": [
      {
        "id": "copas_7_1",
        "nome": "Sagaz Recebe um ponto em",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Sagacidade - pode ultrapassar o limite mximo."
      },
      {
        "id": "copas_7_2",
        "nome": "Mente Assimilada Sempre",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , vocpode usar um para adicionar ao resultado."
      },
      {
        "id": "copas_7_3",
        "nome": "Perfeccionista Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)ealizar um teste que inclua Sagacidade , anule no resultado."
      },
      {
        "id": "copas_7_4",
        "nome": "Solerte",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , você pode substituir qualquer nmero de no resultado por"
      },
      {
        "id": "copas_7_5",
        "nome": "Potncia Mental",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , adicione ao resultado. Pode ser ativado em conjunto com Mente Assimilada acumulando os efeitos."
      },
      {
        "id": "copas_7_6",
        "nome": "Genialidade",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , substitua todos os por pilha de dados. 129 e A C E 3+ B A . E 5+ A , E 7+ 6 1 na F - A e A C E 3+ B A . E 5+ A , E 7+ 6 1 na"
      }
    ]
  },
  {
    "id": "copas_8",
    "nome": "Regenerativa",
    "carta": "8 de Copas",
    "valor": "8",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A capacidade regenerativa do corpo do(a) Infectado(a)mpliada alm dos limites humanos.",
    "habilidades": [
      {
        "id": "copas_8_1",
        "nome": "Resistente",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Ignora a penalidade do 4 \\(Lacerao."
      },
      {
        "id": "copas_8_2",
        "nome": "Resiliente Pode se",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Regenerar sem ajuda mdica mesmo quan do reduzido ao 2 \\(Debilito\\o Tempo de Recupero de uma semana."
      },
      {
        "id": "copas_8_3",
        "nome": "Vigoroso Recebe um",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "adicional em cada"
      },
      {
        "id": "copas_8_4",
        "nome": "Res taurao",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Ao concluir uma Recupe rao, dobre os Regenerados."
      },
      {
        "id": "copas_8_5",
        "nome": "Recu perao",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Regenera uma quanti dade de igual oma de Resoluo Potncia as cada cena."
      },
      {
        "id": "copas_8_6",
        "nome": "Reinte grao",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "apaz de se regenerar com pletamente em apenas um dia desde que no perca seltimo , incluindo partes perdidas do corpo e sequelas ou cicatrizes."
      }
    ]
  },
  {
    "id": "copas_9",
    "nome": "Silvestre",
    "carta": "9 de Copas",
    "valor": "9",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A conexo do(a) Infectado(a)om a natureza se aprofunda, concedendo habilidades extraordi rias que podem curar, comandar animais ou at modicar ambientes vivos.",
    "habilidades": [
      {
        "id": "copas_9_1",
        "nome": "Sintonia Natural",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Recebe um ponto em Biologia - pode ultrapassar o limite mximo."
      },
      {
        "id": "copas_9_2",
        "nome": "Cura Verde Pode gastar um",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "para reavivar toda vege ta morta ou severamente danicada que esteja a atinco metros, restaurando seu estado saudvel original."
      },
      {
        "id": "copas_9_3",
        "nome": "Fotossntese Realiza",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "fotossntese completa que o torna esver de ado. No precisa consumir alimentos. Basta o consumo habitual dgua, contato direto com o solo e exposio à luz solar por duas horas dirias."
      },
      {
        "id": "copas_9_4",
        "nome": "Animalismo",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Sempre que o(a) Infectado(a) re alizar um teste para inuenciar o comportamento de animais, adicione AA ao resultado."
      },
      {
        "id": "copas_9_5",
        "nome": "Regio Natural",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Estabelece um Refgio Vivo ereas naturais que equivale a um Refgio de Nvel 4 \\(pág. \\ortalece com a presena contnua doa fec tadoa. Plantas e animais adaptam o ambiente para conforto, proteo e recupero. Leve em considero a Rego em que se encontra ao investir os pontos de Refgio."
      },
      {
        "id": "copas_9_6",
        "nome": "Gnese",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Gaste todos seus para fazer com que ora e fauna locais cresam violentamente em um raio de um quilmetro por ponto gasto. Enquanto durar a cena, as plantas e animais se movem e obedecem à vontade doa\\Infectadoa. Qualquer teste dora ou fauna rola para cada gasto na ativo e mantm dois dados. 130 F - A S S s S . - E 3+ s - E 5+ - s e - E 7+ - s F - A d - - E 3+ - E 5+ - E 7+ e 2 e"
      }
    ]
  },
  {
    "id": "copas_10",
    "nome": "Opressora",
    "carta": "10 de Copas",
    "valor": "10",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A presena do(a) Infectado(a)eixa seus rivais acu ados, hesitantes e mais suscetveis à dominncia.",
    "habilidades": [
      {
        "id": "copas_10_1",
        "nome": "Aproveitador",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que in clua Inuncia , adicione ao resultado se o alvo estiver em posio de inferioridade ou dvida."
      },
      {
        "id": "copas_10_2",
        "nome": "Sugesto Gaste um para",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "forar um alvo hesitante a seguir uma sugesto simples, sem coloc-lo em risco e sem machucar pessoas importantes para ele."
      },
      {
        "id": "copas_10_3",
        "nome": "Condicionamento As um",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "teste bem-sucedido que inclua Inun cia o(a) Infectado(a)e repetir a mesma frase ou comando para outro alvo da cena repetindo o resultado sem rolar novo teste."
      },
      {
        "id": "copas_10_4",
        "nome": "Imposio",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Mantenha um dado adicional em testes que inclu am Inuncia em locais paccos."
      },
      {
        "id": "copas_10_5",
        "nome": "Mesmerizar",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Ao obter AA ou mais em um teste que inclua Inuncia , pode impor uma condio narrativa ao alvo atm da cena - como intimido, obe dincia, silncio, vergonha ou outra condio que interra no comportamento."
      },
      {
        "id": "copas_10_6",
        "nome": "Dominncia",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Adiciona seus pontos de Expreo à Defesa de seu Refo."
      }
    ]
  },
  {
    "id": "copas_j",
    "nome": "Esguia",
    "carta": "Valete de Copas",
    "valor": "J",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A motricidade do(a) Infectado(a)daptada para interagir de forma mais eciente com o ambiente à sua volta, auxiliando a oculto.",
    "habilidades": [
      {
        "id": "copas_j_1",
        "nome": "Infiltrador",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Sempre que o(a) Infectado(a)ealizar um teste que inclua Furtividade em ambiente urbano ou cons trudo, adicione ao resultado."
      },
      {
        "id": "copas_j_2",
        "nome": "Pulso Sombrio",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Gaste um para anular o resultado em um teste que inclua Furtividade . Role novamente e manten do o novo resultado uma vez por teste."
      },
      {
        "id": "copas_j_3",
        "nome": "Esguio As executar Ao de",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Fuga do Conito, se o(a) Infectado(a)\\o for o único alvo vvel de uma ativo de Amea, outro alvo deve ser escolhido."
      },
      {
        "id": "copas_j_4",
        "nome": "Subtegio",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Oa fectadoa\\recisa de para texito em qual quer teste que inclua Furtividade fora de Conito."
      },
      {
        "id": "copas_j_5",
        "nome": "Auxlio das Sombras",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Oa Infectadoa adiciona ace de cada dado de Furtividade mantido ados mantidos de outras Aptids na mesma rola gem no recebem este benefcio."
      },
      {
        "id": "copas_j_6",
        "nome": "Ofuscao",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "O\\(a Infectado\\(a adiciona ace de todos os dados em testes que incluam Furtividade. 131 F - A B e - , E 3+ - E 5+ - E 7+ F A - A e - E 3+ A E 5+ B - E 7+ A 131"
      }
    ]
  },
  {
    "id": "copas_q",
    "nome": "Indomável",
    "carta": "Dama de Copas",
    "valor": "Q",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "A perseverana do(a) Infectado(a)upera os seus limites, permitindo que continue lutando mesmo nas condis mais adversas.",
    "habilidades": [
      {
        "id": "copas_q_1",
        "nome": "Flego Raro",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Adiciona ao resultado em testes que incluam Atletismo com esforo contnuo - resistncia, nata o, escalada, etc."
      },
      {
        "id": "copas_q_2",
        "nome": "Perseverana Gaste um para",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "manter clareza e fora de vontade atm da cena ao entrar no Estado Suscetvel pag. 59, permitindo ao(a) Infectado(a) continuar usando , mesmo que com isso reduza Nvel de Determino e tenha que usar os pontos do Nvel seguinte."
      },
      {
        "id": "copas_q_3",
        "nome": "Disposio Sempre que",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "realizar um teste que inclua Atletismo mantenha um dado adicional."
      },
      {
        "id": "copas_q_4",
        "nome": "Obstinao",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Ao obter AA ou mais em um teste de Atletismo Restaura um no m da cena. Mximo de um ponto por cena."
      },
      {
        "id": "copas_q_5",
        "nome": "Irredutvel",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Gaste dois para ignorar qualquer penalidade decorrente da reduo do na rodada."
      },
      {
        "id": "copas_q_6",
        "nome": "Intrpido",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Oa fectadoa\\mune a qual quer efeito que geraria penalid des externas ou o impediria de agir normalmente. 132 F A A - e d o d , E 3+ , d E 5+ d S E 7+"
      }
    ]
  },
  {
    "id": "copas_k",
    "nome": "Primordial",
    "carta": "Rei de Copas",
    "valor": "K",
    "categoria": "Evolutivas",
    "naipe": "copas",
    "suitIcon": "♥",
    "letter": "F",
    "descricao": "O DNA do(a) Infectado(a)ntegra a mais pura esncia da Assimilo, permitindo-o interagir com a prpria fora evolutiva e com a Assimilo presente nos seres à sua volta.",
    "habilidades": [
      {
        "id": "copas_k_1",
        "nome": "Primal",
        "custo": "A",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "O primeiro utilizado pelo a fectadoa\\m cada cena de Conito é gratuito."
      },
      {
        "id": "copas_k_2",
        "nome": "Supressor Gaste um para",
        "custo": "AA",
        "custoSimbolos": {
          "A": 2,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "anular no resultado de qual quer teste do(a) Infectado(a)m Conito."
      },
      {
        "id": "copas_k_3",
        "nome": "Subjugar Em cenas de",
        "custo": "AAA",
        "custoSimbolos": {
          "A": 3,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Conito, quando investe pontos em Neutralizar Amea, se o(a) Infectado(a)em maior que o alvo, aumente em AA o resultado."
      },
      {
        "id": "copas_k_4",
        "nome": "Proeza",
        "custo": "AAAA",
        "custoSimbolos": {
          "A": 4,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Gasta dois para substi tuir o nvel no Instinto selecionado para o teste pelo seu para denir a pilha de dados rolados."
      },
      {
        "id": "copas_k_5",
        "nome": "Sinergia",
        "custo": "AAAAA",
        "custoSimbolos": {
          "A": 5,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Consegue pagar custos de utilizados por aliados."
      },
      {
        "id": "copas_k_6",
        "nome": "Poder Inesgotvel",
        "custo": "AAAAAA",
        "custoSimbolos": {
          "A": 6,
          "B": 0,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "No gasta para as prprias ativs. 133 F A e e C - E E 3+ e E E 5+ e E 7+ e ASSIMILAÇÕES ADAPTATIVAS Nem toda transformaivre de custo, mas algumas são tão valiosas que o preo parece justo. As ASSIMILAES ADAPTATIVAS surgem quando a simbiose entre o corpo do(a) Infectado(a)ora da Assimilaão encontram um equilbrio instvel: o ganho é real, mas sustent-lo exige sacrifcios. Essas mutaes aprimoram sentidos, fora, resistncia ou mesmo habilidades incomuns, mas pedem algo em troca - seja uma nova rotina, uma compromete a vantagem obtida. Em jogo, as cartas de Ouros representam essas adaptaes. Seus efeitos podem seteis, mas estão atrelados a condies narrativas e"
      }
    ]
  },
  {
    "id": "ouros_a",
    "nome": "Anatômica",
    "carta": "Ás de Ouros",
    "valor": "A",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Oa fectadoa\\ofre transforms fsicas profundas, moldando seu corpo para combate e deslocamento, porm distorce a alimento e a motricidadena.",
    "habilidades": [
      {
        "id": "ouros_a_1",
        "nome": "Presas Aumentadas",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Gasta um para usar a caracterstica Letal \\(pág. \\o morder. Depois de ingerir carne crua, ignora o custo pelas prximas 4 horas."
      },
      {
        "id": "ouros_a_2",
        "nome": "Nadadeiras Gasta um para",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "se des locar debaixo dgua na velocidade normal. Perde um nvel em Furtividade mnimo 0."
      },
      {
        "id": "ouros_a_3",
        "nome": "Guelras Guelras funcionais",
        "custo": "BBB",
        "custoSimbolos": {
          "A": 0,
          "B": 3,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "se formam nas laterais do pes coo, permitindo respirar debaixo dgua, porm consome o dobro dgua."
      },
      {
        "id": "ouros_a_4",
        "nome": "Braos Alongados",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Os bros do(a) Infectado(a)longam, aumen tando seu alcance. Quando investe pontos em Neutralizar Amea, o alvo perde no resultado do turno seguinte. Perde um nvel em Manufaturas mnimo 0. 134 G G B d e - E 3+ - C"
      },
      {
        "id": "ouros_a_5",
        "nome": "Poder de carga",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "O tronco e os membros permitem carregar o triplo da carga normal e dobra os pontos investidos em Neutralizao de Ameaa. Perde permanentemente todos os nveis em Manufaturas."
      },
      {
        "id": "ouros_a_6",
        "nome": "Alado",
        "custo": "BBBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 6,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Desenvolve asas de queratina orgnica capazes de voo pleno. As de Fuga recebem AA adi cionais. A estrutura das asas im pede o uso de coletes, mochilas ou vestimentas que cubram os ombros ou o trax."
      }
    ]
  },
  {
    "id": "ouros_2",
    "nome": "Cutânea",
    "carta": "2 de Ouros",
    "valor": "2",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "A pele do(a) Infectado(a)a nha novas capaci dades, auxilian do ao mesmo tempo que diculta sua intero com o ambiente.",
    "habilidades": [
      {
        "id": "ouros_2_1",
        "nome": "Pele Aderente",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "A pele do(a) Infectado(a)passa a transpi rar com substncias adesivas e mutveis. Pode aderir a superfcies verticais e se mover por paredes ou tetos sem testes que incluam Atletismo . Contudo, re sultados em testes de Fuga correndo so reduzidos em"
      },
      {
        "id": "ouros_2_2",
        "nome": "Pele Ajustvel A pele se",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "ajusta à ilumino do ambiente, tornando oa Infec tadoa\\ais difcil de perceber ereas escuras ou em sombras. Mantenha um dado a mais em testes que incluam Furtividade em baixa luz. Sofre penalidade de em testes que incluam Expreo sob luz direta."
      },
      {
        "id": "ouros_2_3",
        "nome": "Sentir Vibras A epiderme",
        "custo": "BBB",
        "custoSimbolos": {
          "A": 0,
          "B": 3,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "se torna altamente sensvel, permitin do detectar vibrs e presss em superfcies. Adicione em testes que incluam Percep til. Estmulos inesperados causam res abruptas, re duzindo em testes queincluam Reao"
      },
      {
        "id": "ouros_2_4",
        "nome": "Cheiro Nocivo",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Pelo custo de um , a pele do(a) Infectado(a)\\ibera compostos qumi cos que geram uma a seres vivos pelo restante da cena, aumentando em o custo de ativs ou anulando em testes, conforme o caso. O odor liberado provoca uma reduo de em testes sociais do(a) Infectado(a)o atacante afetado por 2 cenas, contando a cena em que foi usado."
      },
      {
        "id": "ouros_2_5",
        "nome": "Mudar Corpo",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Oa fectadoa\\e controlar pequenas alters de cor, calor ou textura em sua pele. Gaste um para adicionar AA em um teste que inclua Furtividade , disfarce ou atuo corporal por cena. Roupas que cobrem o tronco anulam o efeito."
      },
      {
        "id": "ouros_2_6",
        "nome": "Sentir o Ar",
        "custo": "BBBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 6,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "A pele se torna um sistema de absor o sensorial completo. Oa\\ Infectadoa\\etecta sinais eltricos, vars de temperatura e vibrs em um raio de 3 quilmetros. Pode ignorar testes que incluam Percep em situs em que a informo seja ttil, auditiva ou ssmica. A pele queima sob sol direto, levando à perda de trs por hora exposta sem proteo. 135 E 5+ E 7+ - - G - - B - - A . - A - A - A . E 3+ e - P C A A E 5+ e E 7+ s"
      }
    ]
  },
  {
    "id": "ouros_3",
    "nome": "Camaleônica",
    "carta": "3 de Ouros",
    "valor": "3",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Oa fectadoa\\esenvolve camuagem natural, se ajusta ao ambiente e aos outros, mas perde controle sobre impulsos visuais e compromete suas sensibilidades.",
    "habilidades": [
      {
        "id": "ouros_3_1",
        "nome": "Camalnico",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "A pigmento da pele do(a) Infectado(a)e se fundir ao ambiente. Adicione em testes que in cluam Furtividade ao se manter imvel. Perde um sempre que sofre queimaduras de sol, mesmo que suaves."
      },
      {
        "id": "ouros_3_2",
        "nome": "Mudar o Rosto",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Oa fectadoa\\e tensionar msculos e des locar cartilagens menores para alterar parcialmente o formato do rosto. Mantm 1 dado adicional em testes para se disfarar. Contudo, sofre penalidade de em testes que incluam Percep quando o sentido testado for audio. BBA Camuflagem O corpo do(a) Infectado(a)assa a reagir reexi vamente a padrs visuais externos para se ocultar. Os dados de Furtividade so substitudos por BBCC Viso Perifrica: Os olhos do(a) Infectado(a)altam leve men te para fo ra darbitas aumentando a viso perifrica e podem se virar em dires distintas. Recebe um ponto em Percep que pode ultrapassar o limite mximo e reduz a viso de profundidade, sofrendo uma penali dade de em testes de pontaria que incluam Atletismo ou Armas"
      },
      {
        "id": "ouros_3_3",
        "nome": "Malemoncia",
        "custo": "BBC",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "O corpo do(a) Infectado(a)assa a reagir a alte rs emocionais, adaptando sua aparncia in conscientemente ao seu humor no momento. Oa\\ Infectadoa adiciona AA em inters sociais, exceto quando esttentando esconder informs, situo em que sofre penalidade de adicional. BBBBAA Invisibilidade: Oa fectadoa\\onsegue gastar um parcar completamente invisvel pelo restante da cena. Oa\\ Infectadoa\\o pode voltar a \\034car visvel antes disso mesmo que deseje."
      }
    ]
  },
  {
    "id": "ouros_4",
    "nome": "Escamosa",
    "carta": "4 de Ouros",
    "valor": "4",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Escamas cobrem o corpo doa fectadoa, forta lecen do sua resistncia mas atrapalhando a maneira que reage aos seus arredores.",
    "habilidades": [
      {
        "id": "ouros_4_1",
        "nome": "Escamoso",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Escamas reduzem em um o dano cortan te sofrido. Perde em testes que incluam Expreo com pessoas no Assimiladas que desconhecem Assimils."
      },
      {
        "id": "ouros_4_2",
        "nome": "Escalador Escamas surgem",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "nas mos e s. Anda ou escala superfciesperas, mantendo um dado adicional em testes que incluam Atletismo . Perde em testes de Furtividade em ambientes urbanos."
      },
      {
        "id": "ouros_4_3",
        "nome": "Escorregadio As escamas se",
        "custo": "BBC",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "deslo cam e se adaptam melhorando a locomoo em superfcies instveis ou escorregadias. Ao tentar manter estabilidade mantm um dado adicional. Troca de pele a cada ms, sofren do dano dobrado por 24 horas as a troca. 136 G"
      },
      {
        "id": "ouros_4_4",
        "nome": "A - d - A -",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "2 . E 3+ - - B . E 5+ - - C E 7+ e G - B - A A -"
      },
      {
        "id": "ouros_4_5",
        "nome": "Escamas Reativas",
        "custo": "BBBC",
        "custoSimbolos": {
          "A": 0,
          "B": 3,
          "C": 1
        },
        "minAssimilacao": 7,
        "efeito": "As escamas se endurecem e podem retaliar ao toque, causando um de dano em quem o atacar ou adi ciona para Neutralizo da Amea, conforme o caso. O toque se tornspero, adicionando manifests tteis de afeto. BBBBA Evaso Natural: O corpo se adapta para reagir a ataques e deslo camento. Se alvejado, o(a) Infectado(a)causa duas ao atacante, aumentando em o custo de suas ativs ou anulando AA do resultado, conforme o caso. BBBBAA Imunidade ao Calor: As escamas se aprimoram e so capazes de absorver calor ou luminosidade. Oa fectadoa\\mune a qualquer dano trmico \\(fogo, calor, abraso..., mas se torna reluzente sob ilumino articial, sofre uma penalidade de AA em testes de Furtividade nesse contexto."
      }
    ]
  },
  {
    "id": "ouros_5",
    "nome": "Óssea",
    "carta": "5 de Ouros",
    "valor": "5",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Muts no sistemsseo doa fectadoa, alterando sua estrutura e composio para exceder os limites do ser humano comum, porm a peculia ridade de sua anatomia traz novos desaos.",
    "habilidades": [
      {
        "id": "ouros_5_1",
        "nome": "Ossos Reativos",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Espculos sseos brotam da pele. Sempre que sofre dano de um golpe corpo a corpo, causa um ponto de dano ao agressor. Contudo, sofre uma penalidade de em testes que incluam Expres o com as protuberncias expostas."
      },
      {
        "id": "ouros_5_2",
        "nome": "Maleabilidade",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "As articuls do(a) Infectado(a)or nam hipermveis, capazes de se dobrarem engulos incomuns. Mantenha um dado adicional em testes que incluam Furtividade Contudo, sofre penalidade de em testes que incluam Atletismo que envolvam postura ou equilbrio. BBA Lminas Ósseas O corpo projeta lminasseas nos antebraos ou joelhos. Adiciona em testes de ataque corpo a corpo com mas ou Atletismo . Contudo, adiciona ao resultado de testes com Medicina ou Biologia usados no corpo doa fectadoa."
      },
      {
        "id": "ouros_5_3",
        "nome": "Presas de Mamute",
        "custo": "BBBC",
        "custoSimbolos": {
          "A": 0,
          "B": 3,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "Oa fectadoa\\ria presas de mamute. Em Con ito adiciona e reduz uma no resultado de testes para Neutralizar Amea. BBBAA Exoesqueleto: Por trs o(a) Infectado(a)pode, ato nal da ce na, estender e projetar seus ossos para fora do corpo, fazendo a funo de exoesqueleto. Fontes de dano cortante ou perfurante \\(incluindo balas de armas de fogo de atdio calibre\\o ignoradas nesse tempo, perodo em que o(a) Infectado(a) no pode mover sua mandbula, impossibilitado de falar. BBBBAA Gigante: Por quatro pontos de Assimilo , oa fecta do\\(a pode dobrar de tamanho, ganhando fora e agilidade sobre-humanas atm da cena. Todas os testes fsicos do(a) Infectado(a)antm dois dados adicionais, mas adiciona a todos os testes com Furtividade e/ou Percep durante o efeito. 137 E 3+ 1 - A C a E 5+ - P CC E 7+ G -"
      },
      {
        "id": "ouros_5_4",
        "nome": "A - -",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": ". A A Ar - C E 3+ - A B E 5+ e E 7+ e - C"
      }
    ]
  },
  {
    "id": "ouros_6",
    "nome": "Gastrointestinal",
    "carta": "6 de Ouros",
    "valor": "6",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "O sistema digestivo do(a) Infectado(a)e consumir ampla variedade de nutrientes, mas exclui a dieta humana, o prazer na alimento e pode gerar desconfortos.",
    "habilidades": [
      {
        "id": "ouros_6_1",
        "nome": "Salivacida",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "O sistema digestivo do(a) Infectado(a)e con sumir qualquer matria orgnica. O odor de seus idos estomacais causa desconforto, gerando uma penalidade de em testes que incluam Inuncia"
      },
      {
        "id": "ouros_6_2",
        "nome": "Ruminante Estmago",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "segmentado permite ao(a) Infectado(a) ar zenar alimento para atma semana, mas precisa ruminar as cada refeio."
      },
      {
        "id": "ouros_6_3",
        "nome": "Estago Restaurador",
        "custo": "BBB",
        "custoSimbolos": {
          "A": 0,
          "B": 3,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Regenera um por re feo completa, mas no consegue comer comida processada."
      },
      {
        "id": "ouros_6_4",
        "nome": "Jato ido",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Oa fectadoa\\e gastar um de seu resultado em Ao para expelir ácido digestivo em um alvo, causando uma , aumentando em o custo de suas as ativs ou reduzindo em os resultados obtidos em testes, conforme o caso. Este efeito dura uma rodada por doa fectadoa. A saliva do(a) Infectado(a) ida e causa queimaduras, mesmo quando no hnteno."
      },
      {
        "id": "ouros_6_5",
        "nome": "Imunidade Intoxicao",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Oa\\Infectadoa\\o sofre nenhum tipo de intoxicao ou envenenamento, porm no sente prazer em refeis, mesmo que especiais - oa\\ Infectadoa\\o Restaura Determino co mendo algo raro ou que goste muito, como para outros personagens."
      },
      {
        "id": "ouros_6_6",
        "nome": "Gluto",
        "custo": "BBBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 6,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "Oa fectadoa\\e se alimentar de qual quer coisa que consiga mastigar e engolir. Se car um dia inteiro sem comer sofre grave desconforto estomacal e perde um ponto de Determinao por hora."
      }
    ]
  },
  {
    "id": "ouros_7",
    "nome": "Respiratória",
    "carta": "7 de Ouros",
    "valor": "7",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Aprimora o controle respiratrio permitindo que o(a) Infectado(a)obreviva em ambientes hostis, mas perturba a comunico e amplica res sensoriais.",
    "habilidades": [
      {
        "id": "ouros_7_1",
        "nome": "Pulmo Grosso",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Respira ar rarefeito, fuma ou detritos sem pena lidades, mas adiciona em testes que incluam Furtividade , pois sua respiro é ruidosa. BA Flego Estendido Prende a respiro por at5 minutos sem realizar testes. Odores fortes ou ataques ao olfato resultam em perda de um ponto de Determino"
      },
      {
        "id": "ouros_7_2",
        "nome": "Sopro Poderoso Gasta um",
        "custo": "BBC",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "ponto de Assimilo para expirar com grande presso torica. Empurra trs metros ou cobre de poeira uma Amea, mesmo sem cau sar dano, adicionando AA para Fuga no Conito. Sempre fala de forma estrondosa, reduz de seus testes sociais com Furtividade que envolvam a voz, como sussurrar ou falar discretamente."
      },
      {
        "id": "ouros_7_3",
        "nome": "Flego Inumano",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Com uma inspiro profunda aumenta sua tole rncia ao estresse fsico. Pode Agir por Instinto sem custo de Assimilo. Sofre penalidade de um dado mantido em testes que envolvam Conhecimentos atnal da cena. 138 G B - B . ma s E 3+ e e A P C A E E 5+ d - E 7+ - d G B - C d . e - B E 3+ -"
      },
      {
        "id": "ouros_7_4",
        "nome": "Flego Reparador",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "O controle respiratrio restaura o equilbrio psi colgico. Ao perder pode perder no lugar - se aplica apenas para perda, no para usos ativos de BBBBAA Flego Infinito: Pulms do(a) Infectado(a)voluem. Oa fec tado\\(a sobre vive sem ar por tempo indenido. Dobra qualquer efeito de veneno ou intoxico por vias areas."
      }
    ]
  },
  {
    "id": "ouros_8",
    "nome": "Termorreguladora",
    "carta": "8 de Ouros",
    "valor": "8",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "O corpo do(a) Infectado(a)egula calor com preci so letal, alterando o ambiente ao redor, mas exige cautela com toques, desgastes e equilbrio trmico.",
    "habilidades": [
      {
        "id": "ouros_8_1",
        "nome": "Resistncia Trmica",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Temperatura corporal controlada. Frio ou calor moderados no o afetam, mas sua sudorese é constante e ácida, provocando irrito em quem o toca. Contato fsico prolongado com outra perso nagem \\(ex: imobilizs, transporte ou socorro\\ o faz adicionar em todo teste atm da cena \\(no cumulativo."
      },
      {
        "id": "ouros_8_2",
        "nome": "Conduzir Calor",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Oa fectadoa\\bsorve parte do calor do ambiente. Aquece objetos ou pes soas ao toque, impede hipotermia de personagens ou reduz a temperatura de alimentos. Sua Regenero de re duzida pela metade sem fontes de calor para absorver. BBA Gerar Calor Libera pulsos de calor. Gastar um aumen ta temperatura ambiente, penalizando em por fatiga todos os presentes na cena nos testes que incluam Resoluo ou Potncia . Ou aumentam em o custo das Ativs de Amea. BBBA Sangue Quente: O sangue aquece e acelera a circulo, me lhoran do reexos. Gastar um permite manter dois dados adicionais em testes que incluam Reao . Isso sobrecarrega o corpo fazendo-o perder um em s fsicas atm da cena. BBBBA Exala Vapor: Oa fectadoa\\mite vapor constante, ofuscando viso dos adversrios. Ataques de longo alcance que mirem alvos nrea sofrem duas , aumen tando em o custo de ativs ou perdendo AA dos resultados, conforme o caso. Ataques de longo alcance a partir drea afetada tamm sofrem duas BBBBBB Esquentar/Esfriar Regio: O controle e converso de temperatura atingem seu pice. Gastando todos os , pode-se alterar a temperatura de toda uma rego. Cada ponto de investido dessa maneira altera a temperatura em 3 graus Celsius \\(3 C\\ara mais ou para menos. 139 E 5+ d e d . E 7+ - G - B - C - s - e a A C E 3+ - e d E 5+ a P - CC P . E 7+ e e o"
      }
    ]
  },
  {
    "id": "ouros_9",
    "nome": "Neural",
    "carta": "9 de Ouros",
    "valor": "9",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Oa fectadoa\\ra sinapses hiperativas que decifram padrs e ameas com preciso inumana, à custa do descanso, do afeto e da criatividade espontnea.",
    "habilidades": [
      {
        "id": "ouros_9_1",
        "nome": "Pulso Mental",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "A resposta cognitiva do(a) Infectado(a)primora. Ao gastar um pode repetir um teste que inclua Conhecimentos, mantendo o segundo resultado. Contudo, a sobrecarga sensorial causa insnia - sua Recupero no Restaura se no estiver em ambiente isolado, silencioso e escuro por um descanso de ao menos 6 horas."
      },
      {
        "id": "ouros_9_2",
        "nome": "Prever Dano Reexos",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "involuntrios que o zem prever padrs repeti tivos. Ao ser alvejado por um segundo efeito danoso, reduz o dano sofrido em um ponto. Perde um se estmulos visuais ou sonoros simultneos esto em cena. BBA Prever Ameaa O crebro estto acelerado que antecipa e atrapalha uma Amea durante o Conito. Em seu turno, gaste um e escolha Reao ou Sagacidade como o Instinto da rolagem. Role seu teste e reserve os resultados, cada pode anular e cada pode anular outra no resultado da Amea. Sua Ao se resolve antes da Amea com os pon tos restantes, se houver."
      },
      {
        "id": "ouros_9_3",
        "nome": "Sintonia Mental",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Prevê possveis falhas em As de outros Infecta dos. Gastar um adiciona ao resultado do teste de um aliado fora de Conito dando-lhe con selhos. As previss tornam a convivncia difcil, gerando penalidade de nos testes que incluam Inuncia ou Expreo BBBBA Viso Mental: Ao obter AA ou mais em um teste de Conheci mento, permite adquirir uma informo vital sobre o tema em questo. Essa informo é convel e vlida por toda a campanha. A lgica reduz a plasticidade dos pen samentos - recebe adi cional em rolagens criativas ou improvisadas. BBBBAA Viso Verdadeira: O crebro alcana hiperco necti vidade dando acesso a informs do ambiente e dos prprios instintos. Per mite pedir uma informo oculta ao\\ssimiladora\\ por cena gastando e no precisa de testes. Profundidade, preciso e relevncia da infor mo da Aventura aumentam a cada ponto gasto. 140 G B e d fa - d e A C B - E 3+ - e B - C . E 5+ - - C - E 7+ - - e -"
      }
    ]
  },
  {
    "id": "ouros_10",
    "nome": "Cardiovascular",
    "carta": "10 de Ouros",
    "valor": "10",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Oa fectadoa\\onsegue controlar seu coro ao extremo, melhorando sua resposta a crises, po rm pode passar por instabilidades ao longo do dia.",
    "habilidades": [
      {
        "id": "ouros_10_1",
        "nome": "Sangue Frio",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "A circulo se adapta a situs de risco extremo. No sofre penalidades em situs de tenso, medo ou risco. Sofre penalidade de em testes que incluam Manufaturas pela sensibilida de reduzida."
      },
      {
        "id": "ouros_10_2",
        "nome": "Transe A circulo",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "controlada permite Restaurar o dobro da quantidade normal de em toda Recupera o em que o(a) Infectado(a)iver sua Sade completa. BBA Sangue Furioso O sangue retece os msculos com fora explosiva. Gaste um para manter dois dados adicionais em testes que incluam Potncia ou Atletismo . Perde um nm da rodada."
      },
      {
        "id": "ouros_10_3",
        "nome": "Fingir Morte",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Reduz o \\035uxo sanguneo quase parando o corao por até 5 minutos. Uma dieta pobre em ferro considera as penalidades de como um Nvel inferior."
      },
      {
        "id": "ouros_10_4",
        "nome": "Sangue Regenerativo",
        "custo": "BBBBC",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "uxo sanguneo direcionado permite regenera o localizada. Ao gastar um mantm um dado adicional e Regenera um . Quando o \\034zer, oa\\ Infectadoa\\o pode anular em seus resultados de nenhuma forma. BBBBAA Sangue Potente: O sistema cardiovascular entra em estado de hi peruxo. Gaste todos os para manter um dado adicional por ponto gasto em As fsicas pelo restante da cena. 141 G -"
      },
      {
        "id": "ouros_10_5",
        "nome": "B - d - e s E",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "3+ S E 5+ - d s C E 7+ - e"
      }
    ]
  },
  {
    "id": "ouros_j",
    "nome": "Fitomórfica",
    "carta": "Valete de Ouros",
    "valor": "J",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Fuso com o mundo vegetal transforma o corpo do(a) Infectado(a)em raiz, escudo e fonte de cura, desde que jamais perca o contato com o solo.",
    "habilidades": [
      {
        "id": "ouros_j_1",
        "nome": "Sintonia Verde",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Oa fectadoa te a vida vegetal ao seu redor. Ao gastar um sente a presena, tipo e condio de plantas num raio de 30 metros, desde que esteja descalo ou com os pés nus no solo."
      },
      {
        "id": "ouros_j_2",
        "nome": "Casca Grossa Casca vegetal",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "se forma sobre a epiderme, aumen tando em um a Resoluo pode ultrapassar o limite mximo. Sofre dano dobrado de queimadura \\(in cluindo fogo, calor extremo, frio extremo ou ácido."
      },
      {
        "id": "ouros_j_3",
        "nome": "Fotorreceptores Pelos",
        "custo": "BBB",
        "custoSimbolos": {
          "A": 0,
          "B": 3,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "corporais se tornam folhas e passa a realizar fotossntese. No precisa consumir alimentos. Basta o consumo habitual de gua, contato direto com o solo e exposio à luz solar por duas horas drias. Perde um anal do dia se nzer."
      },
      {
        "id": "ouros_j_4",
        "nome": "Raes",
        "custo": "BBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 4,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Ao repousar, de seu corpo nascenas razes por onde se extrai gua e nutrientes do solo man tendo estabilidade mesmo em terrenos difceis. Dormir sem contato direto com o solo impede de Restaurar"
      },
      {
        "id": "ouros_j_5",
        "nome": "Curar o Solo",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 7,
        "efeito": "Reduza um completo para nutrir um bioma local, regenerando parte dora: remove contamins e restaura o solo criando conexo permanente e um vnculo emocional com o local. Testemunhar a degrado de um bioma conectado causa perda de um"
      },
      {
        "id": "ouros_j_6",
        "nome": "Cura Comunal",
        "custo": "BBBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 6,
          "C": 0
        },
        "minAssimilacao": 9,
        "efeito": "O corpo assume propriedades vegetais. Gaste dois para converter o terreno num raio de 20 metros em um ambiente regenerativo. Aliados que tocarem o solo Regeneram um por rodada durante a cena. Mortos nesse ambiente fazem suas razes se espalharem criando nova vegeto local com o dobro da biodiversidade original - uma marca permanente de sua existcia."
      }
    ]
  },
  {
    "id": "ouros_q",
    "nome": "Quimiorreceptora",
    "carta": "Dama de Ouros",
    "valor": "Q",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "O olfato do(a) Infectado(a)volui, possibilitando que leia rastros, mentiras e histrias qumicas, mas torna o mundo um tormento sensorial.",
    "habilidades": [
      {
        "id": "ouros_q_1",
        "nome": "Faro Apurado",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "O olfato sofre muts e se expandem por recep tores epidrmicos. Identica substncias qumicas simples e percebe odores em nveis residuais, incluindo feromnioslcool ou putrefa o. Essa sensibilidade causa desconforto e perda de um se passar mais de 5 minutos exposto a odores intensos."
      },
      {
        "id": "ouros_q_2",
        "nome": "Farejar Toxinas O",
        "custo": "BB",
        "custoSimbolos": {
          "A": 0,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "organismo distingue compostos orgnicos detec tando agentes txicos ou contaminantes antes de ingeri-los, toc-los ou inal-los. Essa sensibilidade impede o consumo de comidas com cheiro acen tuado, inclusive preparos bem temperados. Ingerir esses alimentos naltimas 12 horas impede a Restauro de BBA Farejar Rastros Analisa rastros e identica marcadores qumicos residuais. Ao testar Furtividade Sobrevivncia ou Engenharia , adicione AA ao analisar um local onde algo foi movido. Testes que incluam Percep sofrem penalidade de em novos ambientes, pois essas informs novas reduzem a ateno em outras coisas. 142 G B e - - d E 3+ - d . E 5+ S d . E 7+ e s G B - d - - d . ,"
      },
      {
        "id": "ouros_q_3",
        "nome": "BBBC Farejar Sentimentos",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Detecta alters hormonais, percebendo medo, desejo, repulsa, hesito ou mentira baseado em alters qumicas. Gasta um para detectar nuances ou intens emocionais do alvo. Adicione seus dados de Percep a testes que incluam Expres o ou Inuncia com este alvo. Sofre penalidade de em testes do mesmo tipo se realizados com mais de 5 pessoas no ambiente pela mistura de odores."
      },
      {
        "id": "ouros_q_4",
        "nome": "Secrs",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Desenvolve secres cutneas. Podmarcarma trilha, objeto ou personagem para seguir o odor pelas prximas 24h, mesmo sem linha de viso e a longas distncias que pode ser notado por criaturas com faro apurado, penalizando em AA testes que incluam Furtividade contra essas criaturas. BBBBCC Farejar Psicometria: O sistema quimiorreceptor se integra completa men te com sua funo cognitiva. Gaste trs parler\\224 o estado qumico de qualquerea, estrutura, objeto ou cadver, recebe uma revelo precisa do(a) Assimilador(a)obre o passado do alvo - inclusive fatores biolgicos ocultos, no revelados em testes convencionais. Essa conexo e a percepo que tudo se degrada gera penalidade de BB em testes que incluam Resoluo"
      }
    ]
  },
  {
    "id": "ouros_k",
    "nome": "Metabólica",
    "carta": "Rei de Ouros",
    "valor": "K",
    "categoria": "Adaptativas",
    "naipe": "ouros",
    "suitIcon": "♦",
    "letter": "G",
    "descricao": "Um metabolismo fora de controle gera fora, cura e resistncia, mas cobra energia constante e consome o corpo do(a) Infectado(a)e dentro para fora.",
    "habilidades": [
      {
        "id": "ouros_k_1",
        "nome": "Metabolismo Acelerado",
        "custo": "B",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "O metabolismo opera de forma acelerada. Ao Regenerar Sade , Recupera um ponto adicional. Precisa consumir o triplo de calorias drias ou perde um ponto de Sade por dia. Metabolismo Afiado Converte gordura e msculos em energia. Mantm um dado adicional em As de de Reao Potncia ou Resoluo fsica. Penalidade de adicional em testes que envolvam Conhecimentos. BBA Metabolismo Regenerativo Gaste dois para acele rar a Recupero. Rege nera quatro e sofre penalidade de em testes fsicos atnal da cena. Pode ser ativada uma vez por cena e no funciona em Conito. BBCC Imunidade Metalica: Resiste a condis extremas \\(hixia, envenena mento leve, temperaturas, tornando-o imune a elas. Necessidade permanente de ingesto de sais e eletrlitos, no consumi-los diariamente gera uma penalidade cumulativa de por dia em todos os testes."
      },
      {
        "id": "ouros_k_2",
        "nome": "Metabolismo Eficiente",
        "custo": "BBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 5,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "Induz breves surtos hormonais que o tornam mais eciente. Gaste dois para manter dois dados adicionais em teste fsico. As a Ao, perde um para cada mantida no resultado."
      },
      {
        "id": "ouros_k_3",
        "nome": "Metabolizar Instintos",
        "custo": "BBBBBB",
        "custoSimbolos": {
          "A": 0,
          "B": 6,
          "C": 0
        },
        "minAssimilacao": 3,
        "efeito": "Atinge domnio total sobre susiologia. Gaste todos os e distribua da maneira que pre ferir entre Potncia Reao e/ou Resoluo nvel desses Instintos no pode ultrapassar seu . Sofre dano de um por rodada atue desative o efeito. 143 E 3+ e - C E 5+ E 7+ - e . G B s s BC , C d - s A E 3+ - B E 5+ e s C E 7+ e - , . O E s A evolum processo que leva geraes por uma raz. Tentar forar sua aceleraão pode gerar aberraes evolutivas e mutaes imperfeitas. As ASSIMILAES INOPORTUNAS são as que mais destacam a incom preensão de como o parasita assimila e evolui. As Assimilaes aqui apre sentadas trazem situaes inoportunas ao fectadoa, mas de alguma forma o parasita entende que esse é o caminho mais seguro para ele, seu hospedeiro, se adaptar. As Assimilaes aqui apresentadas sempre trazem consigo desconfortos ao fectadoa, seja na aparncia ou na nova forma de viver imposta a ele. No sistema de jogo, as cartas de Espadas representam essas mutaes. Seus efeitos"
      }
    ]
  },
  {
    "id": "espadas_a",
    "nome": "Atrofiante",
    "carta": "Ás de Espadas",
    "valor": "A",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Msculos e tends denham; o corpo doa  fectadoa\\ove em esforo contido, aprenden do a sobreviver com menos, sempre à beira de ruir.",
    "habilidades": [
      {
        "id": "espadas_a_1",
        "nome": "Rigidez Muscular",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "Um processo degenerativo faz com que oa fec tado\\(a sofra rigidez muscular que penaliza em em testes que incluam Potncia"
      },
      {
        "id": "espadas_a_2",
        "nome": "Rigidez Articular A",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "progresso da Assimilo gera rigidez nas ar ticuls e encurtamento dabras musculares, limitando a capacidade de movimentos contnuos. Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia ou Atletismo em açs como corrida, escalada ou nato, sofre uma penalidade de no resultado. Anulando Presses Quando o(a) Infectado(a)lcana um momento de Clareza de Prosito pag. 62, ele pode optar por anular uma associada a uma muto da Assimilo Inoportuna. Uma vez removidas todas as de uma mesma muto, seus efeitos negativos cessam. Na maior parte das vezes, apesar dos efeitos negativos se encerrarem, as muts fsicas que o corpo sofreu ainda se mantm, sendo uma prova da diculdade que foi vencida. AVISO Assimils Inoportunas representam algum grau de sofrimento ao(a) Infectado(a) por esncia, so diculdades a superar. Assi milo RPG é um jogo e no deve permi tir que o sofrimento de Infectados passe a jogadores , portanto é importante que o ambiente seja confortvel e acolhedor para que, em caso de gatilhos e sangramentos, o(a) Jogador(a)enha abertura para pedir uma narro mais cuidadosa, dando uma oriento ao\\arradora. A Sesso Zero ver pag. 231\\e ajudar a garantir que nenhum gatilho seja acionado e, caso alguma Assimilo caia em um ponto sensvel, no tenha medo de substitu-la ou alter-la. 144 ASSIMILAÇÕES INOPORTUNAS - - H H - - C - B . - A C C - - Nervos Atrofiados O processo degenerativo inicial da Assimilo atinge termins nervosas perifricas. Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao para reagir a estmulos rpidos, sofre uma penalidade de no resultado. Digesto Ineficaz A atroa atinge o sistema digestivo doa fecta do\\(a, fazendo com que precise comer constante mente \\(mnimo de 3 vezes por hora\\m pequenas quantidades ou sua prxima fase de Recupero no terfeito. Se o(a) Infectado(a)ngere pors maiores de alimento, tudo que foi ingerido é regur gitado e perde um e um Atrofia Muscular A atroa gera uma perda signicativa de resistn cia. Sempre que o(a) Infectado(a)alhar em qualquer teste que inclua Potncia ou Resoluo , sofre um ponto de dano à Sade por mantida. Falncia A falncia atinge nvel sistmico que fra giliza todo o corpo doa fectadoa. Todo dano fsico e todas as penalidades de so dobrados contra ele."
      }
    ]
  },
  {
    "id": "espadas_2",
    "nome": "Neuropática",
    "carta": "2 de Espadas",
    "valor": "2",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Nervos disparam sinais confusos: dor fantasma, tremores e reexos tardios tornam o corpo doa\\ Infectadoa\\ma marionete de si mesmo.",
    "habilidades": [
      {
        "id": "espadas_2_1",
        "nome": "Debilidade A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "Assimilo danica o equilbrio eltrico dos neurnios motores doa fectadoa. Sempre que realizar testes que incluam Atletismo , sofre uma penalidade de no resultado. Inabilidade A degenero nervosa re duz a adaptabilidade do controle motono. Sempre que o(a) Infectado(a)ealizar testes que incluam Manufaturas Erudio ou Expreo , sofre uma penalidade de no resultado. Tremores A instabilidade neuromuscular gera tremores invo luntrios sob estresse. Perde um adicional por mantida em qualquer teste. Desorientao A neuropatia afeta o senso de oriento pacial. Sempre que o(a) Infectado(a)ealizar testes que incluam Percep ou Sobrevivncia envolvendo distncia ou direo, sofre uma penalidade de AA Fragilidade A progresso da falha neural com pro mete a resis tncia corporal, amplicando a percepo da dor. Sempre que o(a) Infectado(a)ofrer dano fsico direto, perde um . Caso o dano reduza seu perde dois Inaptido A falncia nervosa atinge estgio crtico. Durante Conitos, todas as As do(a) Infectado(a)ofrem penalidade de 145 CCC A CCCC - - - d s . CCCCC s C CCCCCC S H C A"
      },
      {
        "id": "espadas_2_2",
        "nome": "CCC A CCCC - - - d s",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": ". CCCCC s C CCCCCC S H C A CC"
      },
      {
        "id": "espadas_2_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "A"
      },
      {
        "id": "espadas_2_4",
        "nome": "Penalidade 4",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "- - - d s ."
      },
      {
        "id": "espadas_2_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "s C"
      },
      {
        "id": "espadas_2_6",
        "nome": "S H C A CC -",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": ", B CCC - d C CCCC es - . CCCCC - d S , d . CCCCCC A e B ."
      }
    ]
  },
  {
    "id": "espadas_3",
    "nome": "Devoradora",
    "carta": "3 de Espadas",
    "valor": "3",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "O metabolismo exige alimento constante; se nega do, devora as reservas internas, corroendo a carne, a pacincia e o foco doa fectadoa.",
    "habilidades": [
      {
        "id": "espadas_3_1",
        "nome": "Coeficiente Calrico A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "Assimilo altera o metabolismo doa fec tado\\(a, exigindo constante ingesto de matria orgnica."
      },
      {
        "id": "espadas_3_2",
        "nome": "Sempre que passar mais de",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "quatro horas sem comer, sofre uma penalidade de em todos os testes ataciar a fome."
      },
      {
        "id": "espadas_3_3",
        "nome": "Ignorcia A necessidade",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "alimentar afeta a cognio."
      },
      {
        "id": "espadas_3_4",
        "nome": "Se estiver hais de duas",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "horas sem comer, o(a) Infectado(a) sofre uma penalidade de sempre que realizar testes que incluam Conhecimentos."
      },
      {
        "id": "espadas_3_5",
        "nome": "Desarticulao O instinto",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "predatrio se intensica."
      },
      {
        "id": "espadas_3_6",
        "nome": "Se estiver h mais de duas",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "horas sem comer, o(a) Infectado(a) sofre uma penalidade de adicional em qualquer teste que inclua Inuncia Apetite Corrosivo A degrado fsica avana."
      }
    ]
  },
  {
    "id": "espadas_4",
    "nome": "Secretora",
    "carta": "4 de Espadas",
    "valor": "4",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Glndulas hiperativas liberauidos e odores; funcionam como defesa instintiva, mas denunciam a presena do(a) Infectado(a)fastam seus aliados.",
    "habilidades": [
      {
        "id": "espadas_4_1",
        "nome": "Mal Odor",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "O corpo do(a) Infectado(a)assa a secretar constan te mente uma substncia pegajosa e de odor forte, mesmo em repouso. Sempre que o(a) Infectado(a) realizar testes que incluam Expreo em ambientes fechados ou com pouca ventilo, sofre uma pe nalidade de Inchao Debilitante A pele do(a) Infectado(a)umula gordura e umidade, tornando difcil o manuseio de objetos delicados. Sempre que realizar testes que incluam Manufaturas ou Armas para manipular armas de fogo, sofre penalidade de Escorregadio A secreo constante forma ulme escorregadio em sua pele, com prometendo equilbrio e tro. Sempre que realizar testes que incluam Atletismo em superfcies instveis ou escorregadias, sofre uma penalidade de Fragi lidade Trmica A presena da secre interfere na regulo trmica. Sempre que o(a) Infectado(a) estiver em ambientes extremos \\(calor ou frio intensos, dobre a penalidade aplicada. 146 H - C - A"
      },
      {
        "id": "espadas_4_2",
        "nome": "Penalidade 2",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "A"
      },
      {
        "id": "espadas_4_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "C ."
      },
      {
        "id": "espadas_4_4",
        "nome": "Penalidade 4",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "s"
      },
      {
        "id": "espadas_4_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "d , ."
      },
      {
        "id": "espadas_4_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "- d E H C - - A . CC A . CCC - A . CCCC - Inflamvel A secreo do corpo do(a) Infectado(a)orna ina vel, fazendo com que qualquer contato com fogo cause um ponto de dano à Sade para cada restante do(a) Infectado(a)erando esses pontos, deixando-o livre da secreo pelo restante da cena. Bufotoxina A secreo de seu corpo é txica. Qualquer toque causa um de dano. Dormir no mesmo cmodo fechado que o(a) Infectado(a)xige de qualquer outra personagem um teste de Resoluo com Medicina que tenha pelo menos AA ou perde um completo."
      }
    ]
  },
  {
    "id": "espadas_5",
    "nome": "Calcificante",
    "carta": "5 de Espadas",
    "valor": "5",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Placas endurecidas formam ossos ridos; roubam mobilidade, impondo rigidez crescente, atrapa lhando a agilidade doa fectadoa.",
    "habilidades": [
      {
        "id": "espadas_5_1",
        "nome": "Endurecido A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "Assimilo endurece ligamentos e tends de forma irregular. Sempre que o(a) Infectado(a)e alizar testes que incluam Furtividade ou Atletismo em açs que exijam leveza ou equilbrio, sofre uma penalidade de Descoordenado Pequenas formsseas irregulares se acumulam em articuls e regis mveis. Sempre que oa\\ Infectadoa\\ealizar qualquer Ao com mltiplos movimentos corporais sucessivos - saltar e correr, atacar e se mover, levantar e atirar \\(...\\ofre pe nalidade de por aço adicional, alm dos custos normais da Ao. Hesitante A calcico avana para a coluna, limitando mo vimento. Sempre que o(a) Infectado(a)ealizar testes para Fuga, cancele metade dos mantidos, arredondando para cima. Travado A progresso da Assimilo causa episios de travamento articular. A cada mantida em tes tes de Potncia ou Reao em Conito, aumente no mesmo valor a quantidade de necesrios para a Fuga doa fectadoa. Combalido As articuls do(a) Infectado(a)ornaram to ri das que todos seus testes fsicos substituem os que seriam rolados por Condrocalcinose A calcico atinge grau to severo que oa fec tadoa\\ofre uma penalidade de adicionais em todos os testes fsicos. 147 CCCCC e CCCCCC 1 S H - C - B ."
      },
      {
        "id": "espadas_5_2",
        "nome": "Penalidade 2",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "- A"
      },
      {
        "id": "espadas_5_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "- A"
      },
      {
        "id": "espadas_5_4",
        "nome": "CCCCC e CCCCCC",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "1 S H - C - B . CC - A CCC - A CCCC"
      },
      {
        "id": "espadas_5_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "e"
      },
      {
        "id": "espadas_5_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "1 S H - C - B . CC - A CCC - A CCCC C - A CCCCC 1 6 . CCCCCC - CCC"
      }
    ]
  },
  {
    "id": "espadas_6",
    "nome": "Fotossensível",
    "carta": "6 de Espadas",
    "valor": "6",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Luz e claridade tornam-se agressivas; pele e olhos ardem, empurrando o(a) Infectado(a)ara sombras e isolamento.",
    "habilidades": [
      {
        "id": "espadas_6_1",
        "nome": "Viso Sensvel A Assimilo",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "altera a pigmento e sensibilidade dos olhos doa fectadoa, tornando-os incapazes de se adaptar bem à claridade."
      },
      {
        "id": "espadas_6_2",
        "nome": "Sempre que",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "oa\\ Infectadoa\\stiver exposto à luz intensa, sofre penalidade de em testes que incluam Percep Pele de Vampiro A sensibilidade comea a reagir negativamente à rado solar."
      },
      {
        "id": "espadas_6_3",
        "nome": "Sempre que",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "o(a) Infectado(a)assar mais de trinta minutos sob luz solar direta, perde um e um Enxaqueca A fotossensibilidade provoca enxaquecas severas."
      },
      {
        "id": "espadas_6_4",
        "nome": "Sempre que",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "o(a) Infectado(a)assar uma cena in teira em local iluminado, no Restaura em sua prxima Recupero."
      },
      {
        "id": "espadas_6_5",
        "nome": "Viso Sensvel As pupilas",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "do(a) Infectado(a)o conseguem mais se adaptar rapidamente."
      },
      {
        "id": "espadas_6_6",
        "nome": "Sempre que sair de um",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "ambiente escuro para um iluminado ou vice-versa, sofre uma penalidade de AA em todos os testes nas primeiras rodadas."
      }
    ]
  },
  {
    "id": "espadas_7",
    "nome": "Litodérmica",
    "carta": "7 de Espadas",
    "valor": "7",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "A pele transforma-se em uma mistura met lica; enfraquece sua resistncia, atrapalha sua intero e em ltima instncia afeta atmesmo o sangue do(a) Infectado(a).",
    "habilidades": [
      {
        "id": "espadas_7_1",
        "nome": "Afasta Animais",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "A infeco mineral se intensica, alterando a bio qumica supercial da pele doa fectadoa. Um odor ferroso passa a exalar de seu corpo, pro vocando res defensivas nos animais ao redor. Qualquer teste que envolva intero com animais sofre uma penalidade de Ossos Fgeis Cristais minerais comeam a se formar nos ossos doa\\Infectadoa, criando salincias visveis em partes do corpo. Essas forms comprometem exibilidade e a capacidade de absoro de impactos da pele, fazendo com que todo dano de impacto contra o(a) Infectado(a)ja aumentado em um ponto. Eletrossensvel As estruturas cristalinas tornam-se um condutor eltrico e comprometem o funcionamento das glndulas sudorparas, dicultando a regulo trmica. Sempre que o(a) Infectado(a)ofrer dano eltrico, o valor do dano é dobrado. Sempre que sofrer dano por calor ou queimadura, perde tamm um Carapaa Disforme As forms minerais atraves sam a derme, provocando dor contnua e extrema sensibilidade ao contato rido. Oa fecta doa o pode usar peas de vesturio estruturadas ou armaduras ridas - como coletes, trajes de conteno ou qualquer equipamento similar. Alm disso, caso no durma sobre uma superfcie macia, sua prxima Recupera o no terfeito. 148 H C B ."
      },
      {
        "id": "espadas_7_2",
        "nome": "Penalidade 2",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "d s ."
      },
      {
        "id": "espadas_7_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "- d"
      },
      {
        "id": "espadas_7_4",
        "nome": "Penalidade 4",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": ""
      },
      {
        "id": "espadas_7_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "e A"
      },
      {
        "id": "espadas_7_6",
        "nome": "H - C - A",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": ". CC CCC d . CCCC - - Muco Oxidante O corpo do(a) Infectado(a)assa a liberar resduos oxidados pelas forms minerais, secretando um muco que enferruja qualquer equipamento ou artefato metlico em contato com o corpo doa  fectadoa\\r uma cena completa, reduzindo um nvel de Qualidade. Adicionalmente, sempre que estiver segurando um equipamento metlico que no seja um artefato e gastar um , qualquer mantida no resultado reduz um nvel de Qualidade do equipamento. gado Estragado A infeco mineral é Assimilada ao sangue, brecarregando o fado. Oa fectadoa\\ precisa fazer tratamento semanal com sangria ou desenvolverirrose heptica. Caso desenvolva a doena o(a) Infectado(a)rde um por semana atue fa um transplante de fado que exige tratamento cirrgico com o teste de Medicina de pelo menos AAAAA"
      }
    ]
  },
  {
    "id": "espadas_8",
    "nome": "Entorpecida",
    "carta": "8 de Espadas",
    "valor": "8",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Os sentidos se arrastam, amortecidos; proteo contra a dor que embota a reo do(a) Infectado(a) e distorce sua oriento.",
    "habilidades": [
      {
        "id": "espadas_8_1",
        "nome": "Agorafobia A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "Assimilo afeta as conexs entre os nervop ticos e o crebro. Oa fectadoa\\ofre percepo distorcida de movimento e contraste em ambientes amplos ou abertos. Sempre que realizar testes que incluam Percep ereas externas ou grandes espos, sofre penalidade de Sensibilidade Auditiva A audio do(a) Infectado(a)orna aguda e sensvel. Qualquer som repentino ou alto pode provocar vertigem ou desoriento. Sempre que estiver exposto a rudos intensos exploss, sirenes, gritos, perde um Sentidos Sobrecarregados Os sentidos do(a) Infectado(a)obrecarregam ao mes mo tempo. Se sofrer simultaneamente exposi o a mltiplos estmulos sensoriais intensos, sofre uma penalidade de em todas as As. Desorientao Aguda O desgaste nos sentidos faz com que oa fecta do\\(a sofra uma penalidade de adicional ao re sultado de testes que incluam Percep ou Reao Devaneios O crebro passa a gerar alucins tteis, visuais e sonoras espontneas. Uma vez por sesso de jogo, em momentos de grande tenso, o(a) Assimilador(a) pode introduzir um estmulo falso, dicultando a Ao doa fectadoa, com isso reduzindo em AA o resultado do teste. Oa\\ssimiladora\\eve descrever a cena com as iluss da alucino e em seguida o que de fato aconteceu. Dessensibilizao Aguda Oa fectadoa\\rde 85% de todos os sentidos, perdendo todos os nveis em Percep na Ficha de Infectadoscando com zero. Esses nveis no podem ser comprados novamente e sretornam se forem anuladas todas as dessa muto atravs de Clareza de Prosito. Toda rolagem que inclua Percep sereita se houver outra Aptido selecionada for necendo dados para a rolagem, do contrrio falha automica. 149 CCCCC - e C CCCCCC so S . H C - A ."
      },
      {
        "id": "espadas_8_2",
        "nome": "Penalidade 2",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "d ."
      },
      {
        "id": "espadas_8_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "- A"
      },
      {
        "id": "espadas_8_4",
        "nome": "CCCCC - e C CCCCCC so S",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": ". H C - A . CC d . CCC - A CCCC"
      },
      {
        "id": "espadas_8_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "- e C"
      },
      {
        "id": "espadas_8_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "so S . H C - A . CC d . CCC - A CCCC - C - . CCCCC CCCCCC C -"
      }
    ]
  },
  {
    "id": "espadas_9",
    "nome": "Aberrante",
    "carta": "9 de Espadas",
    "valor": "9",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Tecidos e órgos redundantes surgem sem harmo nia; aumentam o consumo e reduzem a ecincia dasiologia do(a) Infectado(a).",
    "habilidades": [
      {
        "id": "espadas_9_1",
        "nome": "Anomorfia O corpo",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "do(a) Infectado(a)esenvolvrgos e tecidos desnecessrios em uma busca desesperada por evoluo. A mormo afeta um de seus Ins tintos à escolha doa\\ogadora, reduzindo em um ponto o Instinto escolhido na Ficha de Infectados."
      },
      {
        "id": "espadas_9_2",
        "nome": "Escolha um Instinto no",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "qual tenha pelo menos dois pontos."
      },
      {
        "id": "espadas_9_3",
        "nome": "Pernas Disformes Mormo nas",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "pernas causa perda de mobilida de."
      },
      {
        "id": "espadas_9_4",
        "nome": "Em cada",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "Conito, remova o primeiro que investir em Fuga."
      },
      {
        "id": "espadas_9_5",
        "nome": "Hipersensibilidade A",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "Assimilo afeta as termins nervosas, tor nando-as hipersensveis ao toque."
      },
      {
        "id": "espadas_9_6",
        "nome": "Sempre que",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "oa\\ Infectadoa\\or tocadrmemente ou sofrer dano, perde um Recuperao Debilitada Orgos redundantes drenam recursosiol gicos."
      }
    ]
  },
  {
    "id": "espadas_10",
    "nome": "Hipersensível",
    "carta": "10 de Espadas",
    "valor": "10",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "O mundspero e invasivo, especialmente ao(a) Infectado(a)\\ue sofre de hipersensibilidade; dor ou rudos intensos podem ser particularmente agressivos.",
    "habilidades": [
      {
        "id": "espadas_10_1",
        "nome": "Vulnerabilidade a Dor",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "O sistema nervoso do(a) Infectado(a)orna excesivamente responsivo a estmulos externos. Sempre que sofrer dano fsico, mesmo que mnimo, o(a) Infectado(a)sofre tamm uma penalidade de no prximo teste que incluir Potncia Reao ou Resoluo Vulnerabilidade Emocional A sensibilidade se expande para o campo emocional. Sempre que o(a) Infectado(a)eceber uma crtica, provoco ou escrnio \\(mesmo que narrativamen te leve, sofre uma penalidade de em todos os testes pelo restante da cena. 150 H - C -"
      },
      {
        "id": "espadas_10_2",
        "nome": "Penalidade 2",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "- A"
      },
      {
        "id": "espadas_10_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "- d ."
      },
      {
        "id": "espadas_10_4",
        "nome": "Penalidade 4",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "- s e d ,"
      },
      {
        "id": "espadas_10_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "- C"
      },
      {
        "id": "espadas_10_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "- H C A , . CC - B Dor Degradante O limiar de dor do(a) Infectado(a)se reduz drasti camen te. Toda vez que sofrer dano fsico por ataque corpo a corpo ou queda, perde um Sensibilidade Radical Estmulos ambientais se tornam insuportveis. Em cenas com barulho intenso, temperatura extrema ou ilumino incmoda, o(a) Infectado(a)ofre uma penalidade de AA em todos os testes com Conhecimentos ou Expreo Recuperao Sensvel A hipersensibilidade nervosa impede o descanso re parador. Recupers perdem 50% de ecia ca so o repouso no acontea em ambiente controlado rudos reduzidos, luz baixa e temperatura amena. Essa limito se acumula com outras penalidades de Recupero. Sensibilidade Extrema O sistema nervoso entra em colapso ao ser exposto mltiplos estmulos simultneos. Sempre que houver trs ou mais fontes de estmulo \\(danos, rudos, cheiros, calor..., o(a) Infectado(a)rde imediatamente um e um e no pode manter mais do que um dado em qualquer teste feito até o m da cena."
      }
    ]
  },
  {
    "id": "espadas_j",
    "nome": "Mioclônica",
    "carta": "Valete de Espadas",
    "valor": "J",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "Espasmos e tiques rompem o controle; movimentos errticos minam a sutileza e inviabilizam a preciso do\\(a Infectado\\(a.",
    "habilidades": [
      {
        "id": "espadas_j_1",
        "nome": "Espasmos Involuntrios",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "O corpo do(a) Infectado(a)esponde com movimen tos bruscos a estmulos banais. Sempre que oa\\o gadora obtiver qualquer em uma rolagem, oa\\ Assimiladora\\e narrar um pequeno espasmo ou reo involuntria, como um susto, chute leve ou se virar bruscamente. Aflio Grave Os impulsos se intensicam em situs de ten so. Sempre que o(a) Infectado(a)estiver em uma Cena de Conito, sofre uma penalidade de em qualquer. Ao que requeira controle corporal ncluindo recarga de armas, furtividade ou evitar armadilhas. Movimentos Involuntrios A Assimilo gera impulsos sem relo com o am biente. Ao entrar em uma nova cena, oa\\ Assimiladora\\eve escolher aleatoriamente um dos membros do corpo bro, perna, pescoo etc., que serafetado por movimentos involun trios. Durante essa cena, o(a) Infectado(a)ofre penalidade de em qualquer o que dependa daquele membro. Barulhos Involuntrios O corpo passa a responder a no-estmulos. Em qualquer situo de calma ou silncio absoluto, o(a) Infectado(a)compelido a emitir sons invo luntrios \\(como estalar a lngua, ranger os dentes, bater os dedos ou emitir rudos com a garganta, o que anula automaticamente qualquer tentativa de surpresa, camuagem ou emboscada. Agitao Constante A Assimilo interfere na rotina motora. Infectadoa\\o consegue permanecer imvel por mais de um minuto, mesmo que queira. Sempre que for necessrio repousar ou aguardar em posio, ele perde um por minuto. Debilidade Extrema A compulso se torna de bilitante. Em qualquer teste fsico, oa\\ Infectadoa\\ sofre penalidade de , alm de adicional. Alm disso, deve descartar imediatamente a face de dado com maior nmero de as cada rolagem. 151 CCC - d . CCCC . CCCCC - - CCCCCC a s d H C - - C"
      },
      {
        "id": "espadas_j_2",
        "nome": "CCC - d",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": ". CCCC . CCCCC - - CCCCCC a s d H C - - C CC"
      },
      {
        "id": "espadas_j_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "- d ."
      },
      {
        "id": "espadas_j_4",
        "nome": "Penalidade 4",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "."
      },
      {
        "id": "espadas_j_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "- -"
      },
      {
        "id": "espadas_j_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "a s d H C - - C CC - A CCC - C CCCC - CCCCC O\\( d CCCCCC A C A"
      }
    ]
  },
  {
    "id": "espadas_q",
    "nome": "Disfásica",
    "carta": "Dama de Espadas",
    "valor": "Q",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "A fala se rompe em falhas e sons truncados; pensamento rpido, mas voz irregular, dis tante da comunico habitual.",
    "habilidades": [
      {
        "id": "espadas_q_1",
        "nome": "Desvio de Fala",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "Oa fectadoa\\assa a sofrer lapsos de linguagem em momentos de tenso."
      },
      {
        "id": "espadas_q_2",
        "nome": "Sempre que rolar qualquer",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "em uma aço que envolva comunico verbal, o(a) Assimilador(a)e narrar um erro de fala - troca de palavras, gagueira ou silncio repentino ue compro mete a aço ou exige retrato."
      },
      {
        "id": "espadas_q_3",
        "nome": "Fala Debilitada A Assimilo",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "desorganiza o acesso à lingua gem em situs sociais."
      },
      {
        "id": "espadas_q_4",
        "nome": "Sempre que",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "oa  fectadoa\\ealizar testes que incluam Expres o ou Inuncia em dlogo com personagens doa\\ssimiladora, sofre uma penalidade de se tentar formular frases complexas ou expor argumentos longos."
      },
      {
        "id": "espadas_q_5",
        "nome": "Memria Debilitada O",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "distrbio afeta a memria verbal."
      },
      {
        "id": "espadas_q_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "Oa fecta do\\(a no consegue repetir corretamente instrus ou relatos com mais de uma frase."
      }
    ]
  },
  {
    "id": "espadas_k",
    "nome": "Terminal",
    "carta": "Rei de Espadas",
    "valor": "K",
    "categoria": "Inoportunas",
    "naipe": "espadas",
    "suitIcon": "♠",
    "letter": "H",
    "descricao": "A vitalidade se esgota lentamente; capaci dades desaparecem enquanto a Assimilo toma o corpo do(a) Infectado(a)r completo.",
    "habilidades": [
      {
        "id": "espadas_k_1",
        "nome": "Presso Estendida",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "O corpo do(a) Infectado(a)comea a exibir fa lhas de funcionamento. Sempre que sofrer uma penalidade por , essa penalidade persiste por uma cena adicional, mesmo que a causa original tenha desaparecido. Recuperao Sofrida A recupero do organismo se torna inecaz. Sem pre que Regenerar qualquer quantidade de Sade, o(a) Infectado(a)ofre 1 ponto de dano direto antes da Recupero. 152 H - C C - -"
      },
      {
        "id": "espadas_k_2",
        "nome": "Penalidade 2",
        "custo": "CC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 2
        },
        "minAssimilacao": 1,
        "efeito": "- - - A"
      },
      {
        "id": "espadas_k_3",
        "nome": "Penalidade 3",
        "custo": "CCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 3
        },
        "minAssimilacao": 3,
        "efeito": "- -"
      },
      {
        "id": "espadas_k_4",
        "nome": "Penalidade 4",
        "custo": "CCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 4
        },
        "minAssimilacao": 5,
        "efeito": "- , -"
      },
      {
        "id": "espadas_k_5",
        "nome": "Penalidade 5",
        "custo": "CCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 5
        },
        "minAssimilacao": 7,
        "efeito": "- ."
      },
      {
        "id": "espadas_k_6",
        "nome": "Penalidade 6",
        "custo": "CCCCCC",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 6
        },
        "minAssimilacao": 9,
        "efeito": "- - - CC - . H - C - C CC - Presso por Fracasso A Assimilo desregula respostas motoras e cogni tivas. Sempre que o(a) Infectado(a)falhar em um teste \\(no mantiver qualquer , sofre penalidade de no prximo teste - acumula se persistir falhando. Aptids Arruinadas Aptids comeam a se desintegrar. No incio de cada cena, o(a) Assimilador(a)scolhe aleatoria mente uma Aptido do(a) Infectado(a)Instinto, Conhecimento ou Prtica. Todas as rolagens envolvendo essa Aptido so tratadas como se no tivesse nenhum nvel atnal da cena. Determinao Hesitante O corpo perde consistncia nas respostas. Sempre que o(a) Infectado(a)sar um para manter dados adicionais, ele deve descartar automa ticamente ou do resultado, escolhido peloa\\ssimiladora. Inaptido Extrema O colapso corporal é inevitvel. Todos os testes do a fectadoa\\ofrem penalidade de e ele perde permanentemente um ponto de uma Aptido base \\(scolha doa\\ssimiladora. Esta perda permanece atue esta muto seja anulada. Uma Aptido pode ser reduzida a 0 desta forma, impossibilitando qualquer teste associado a ela. 153 CCC A C CCCC - CCCCC d - A B CCCCCC CC parecem carregar o prprio esprito do ambiente onde surgiram. As ASSIMILAES SINGULARES surgem quando o organismo do(a) Infectado(a) parasita respondem não apenas à sobrevivncia, mas ao chamado silencioso do local que daquele territrio. Seja inspirada pelo predador alfa que ronda a região ou pela resilincia marcada pela histria natural do lugar. No sistema de jogo, as cartas de Paus representam essas raridades. mento que irpresentar uma Assimilaão Singular para os jogadores, abrindo novas possibilidades para que eles escolham ao passar por esse processo de muta."
      }
    ]
  },
  {
    "id": "paus_a",
    "nome": "Bosque",
    "carta": "Ás de Paus",
    "valor": "A",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Tecidos lenhosos e razes internas permitem ao\\ Infectadoa\\egenerar-se em meio a árvores, mas longe de vegeto seu corpo denha, exigindo contato com solo frtil.",
    "habilidades": [
      {
        "id": "paus_a_1",
        "nome": "Embaba A cada hora imvel",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "com os pés ou mos em contato direto com vegeto viva ou solmido, entra em estado de simbiose e Regenera um . Dobra todo dano sofrido nesse perodo. Sofrer dano interrompe o efeito."
      },
      {
        "id": "paus_a_2",
        "nome": "Eucalyptus Se for reduzido",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "aos 1 ou 2, o(a) Infectado(a) pode optar por permanecer imvel por 6 horas em contato com solo frtil para habilitar sua Recupera o como se estivesse no 3. Se for interrompido durante o processo, qualquer teste de Medicina ra viabilizar a Recupero receber adicional no resultado. Araucria Se passar mais de 24 horas sem contato direto com vegeto viva ou solo frtil, o(a) Infectado(a)ofre uma penalidade de em todo teste que inclua Sobrevivncia atestabelecer esse contato por pelo menos 1 hora."
      }
    ]
  },
  {
    "id": "paus_2",
    "nome": "Campina",
    "carta": "2 de Paus",
    "valor": "2",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "O corpo do(a) Infectado(a)dapta ao campo aberto: postura baixa, movimentogeis e per cepo aguada pelo vento e vibrs do solo, garantindo vigilncia constante ereas planas.",
    "habilidades": [
      {
        "id": "paus_2_1",
        "nome": "Alecrim Durante o",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "dia, enquanto estiver exposto à luz solar direta por pelo menos 1 hora, pode gastar um para dispensar a necessidade de alimento gua por 24 horas. Esse efeito no se acumula e é anulado por ambientes sem luz natural \\(interiores, subsolo ou neblina densa."
      },
      {
        "id": "paus_2_2",
        "nome": "Cado A epiderme",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "do(a) Infectado(a)orna parcial mente transparente para otimizar a absoro solar. Enquanto exposto ao sol, Recupera um por cena automaticamente. Contudo, sofre um de ataques baseados em calor ou luz intensa \\(como fogo, laser ou clars bioluminescentes. Maria-da-campina A pele fotossinttica do(a) Infectado(a)o tolera bem a auncia de luz natural. A cada dia passado sem exposio direta ao sol \\(ou fonte equivalente, sofre uma penalidade de em testes de Reso luo atue a exposio seja restabelecida por ao menos 1 hora. 154 ASSIMILAÇÕES SINGULARES I - I s S - S pa -"
      },
      {
        "id": "paus_2_3",
        "nome": "BC A I - d - s",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "1"
      },
      {
        "id": "paus_2_4",
        "nome": "A -",
        "custo": "BC",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "155 156"
      }
    ]
  },
  {
    "id": "paus_3",
    "nome": "Cerrado",
    "carta": "3 de Paus",
    "valor": "3",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Casca grossa protege o(a) Infectado(a)ontra less e aridez; o organismo armazengua em reservas internas e consegue se recuperar as longos pero dos de calor intenso e seca.",
    "habilidades": [
      {
        "id": "paus_3_1",
        "nome": "Tatu-canastra Enquanto",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "estiver sob sol forte ou clima seco, voc recebe um ponto de dano a menos de ataques fsi cos. Esse bônus se perde se estiver em climmido, submerso ou sob chuva intensa."
      },
      {
        "id": "paus_3_2",
        "nome": "Mandacaru Sempre que",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "sofrer dois ou mais pontos de dano em um mesmo ataque, a camada externa de sua carapa se fragmenta em estilhos, ferindo quem estiver em alcance corpo a corpo. O atacante so fre um ponto de dano direto, mas vocamm sofre uma penalidade de em testes de Reao até a carapa regenerar \\(o que scorre as m da cena. Lobo-guar Sua anatomia reage mal à umidade. Sempre que entrar em contato prolongado com gua chuva intensa, submerso, clima encharcado, sofre uma penalidade de em testes que incluam Potncia ou Furtividade até se secar completamente."
      }
    ]
  },
  {
    "id": "paus_4",
    "nome": "Colina",
    "carta": "4 de Paus",
    "valor": "4",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Msculos e tends do(a) Infectado(a)se avolumam para ganhar fora; a resistncia se prolonga em terrenos inclinados e o corpo aprende a economizar energia durante subidangremes.",
    "habilidades": [
      {
        "id": "paus_4_1",
        "nome": "Caxinguel Ignora",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "penalidades por terreno inclinado, es correga dio ou irregular durante deslocamentos e escaladas. Sempre que investir em Fuga, adicione . Alm disso, no pode ser derrubado ou desequilibrado por meios fsicos, a menos que o ataque cause dano."
      },
      {
        "id": "paus_4_2",
        "nome": "Porco-do-mato Recebe",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "adicional em testes que incluam Atletismo ao correr, saltar ou escalar, mas sofre a penalidade de adicional em testes que incluam Furtividade devido à rigidez dos movimentos. Jabuti-piranga Em ambientes planos ou excessivamente nivelados ambientes urbanos, corredores, pisos industriais, sofre menos em testes que incluam Reao at deixar o local ou se adaptar por uma cena inteira."
      }
    ]
  },
  {
    "id": "paus_5",
    "nome": "Desértica",
    "carta": "5 de Paus",
    "valor": "5",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Suor e metabolismo se adaptam à baixa umidade e a temperaturas extremas; o(a) Infectado(a)onsome quantidades reduzidas dgua e desenvolve outras maneiras de se proteger.",
    "habilidades": [
      {
        "id": "paus_5_1",
        "nome": "Suculenta Pode permanecer",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "até 5 dias sem consumigua sem sofrer penalidades."
      },
      {
        "id": "paus_5_2",
        "nome": "Diabo-espinhoso O corpo",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "libera secres que irritam olhos e mu cosas. Agressores corpo a corpo sofrem de dano ou adicional em neutralizo da Amea. Toda mantida pelo resto da cena causa de dano a um aliado prximo. Esquilo Terrestre Passa a cavar buracos para dormir em segurana, perde um se no dormir em uma toca. 157 I - - - A"
      },
      {
        "id": "paus_5_3",
        "nome": "A I - A A A C BC A I -",
        "custo": "BC",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "1 A C 1 BC d"
      }
    ]
  },
  {
    "id": "paus_6",
    "nome": "Florestal",
    "carta": "6 de Paus",
    "valor": "6",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "O corpo do(a) Infectado(a)primora seu equil brio e sua capacidade de se esgueirar em terrenos densos; viso e audio se adaptam à penumbra e a movimento entrrvores é quase imperceptvel aos predadores.",
    "habilidades": [
      {
        "id": "paus_6_1",
        "nome": "Morcego-narigudo Passa a",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "ignorar penalidades por baixa luminosidade natural, incluindo crepsculo, sombra densa ou pe numbra. Esse efeito no se aplica à escurido total nem à auncia de luz articial."
      },
      {
        "id": "paus_6_2",
        "nome": "Sucuri Os sons so",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "absorvidos pela pele. Recebe adicio nal em testes que incluem Furtividade ao se mover em vegeto densa, mas sofre em testes que incluem Expreo , pois a vocalizo doa\\ Infectadoa\\orna abafada e pouco audvel. Rato-do-mato Ao sair abruptamente de ambiente sombreado para um muito iluminado, sofre uma penalidade de em testes que incluem Percep por 1 cena, devido aturo do nervptico."
      }
    ]
  },
  {
    "id": "paus_7",
    "nome": "Manguezal",
    "carta": "7 de Paus",
    "valor": "7",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Poroltram sal e membros se adaptam ao lodo; o(a) Infectado(a)respira e se move em reas encharcadas, resistindo a infecs tpicas de ambientes lamacentos.",
    "habilidades": [
      {
        "id": "paus_7_1",
        "nome": "Mangue-vermelho Pode",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "consumigua salobra ou salina sem qualquer prejuzo."
      },
      {
        "id": "paus_7_2",
        "nome": "Caramujo-do-mangue",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "Consegue respirar parcialmente pela pele em am bientes alagadios, permanecendo submerso por at 10 minutos. No entanto, a pele do(a) Infectado(a) torna-se vulnervel, sofrendo um ponto de dano adicional contra ataques fsicos. Sururu Ao passar mais de 6 horas em ambientes secos ambiente urbano, cerrado, alta montanha, a pele comea a rachar. Sofre uma penalidade de em testes que incluam Reao até ser reidratado por imerso ou umidade ambiental."
      }
    ]
  },
  {
    "id": "paus_8",
    "nome": "Marinha",
    "carta": "8 de Paus",
    "valor": "8",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Pulms e msculos se adaptam à presso e corren tes marinhas; o(a) Infectado(a)ada com ecincia e tolera longas imerss, explorando o oceano sem risco de colapso.",
    "habilidades": [
      {
        "id": "paus_8_1",
        "nome": "Toninha Você se move duas",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "vezes mais rpido ngua do que um humano comum, e no precisa testar Atletismo para nadar, exceto em tempestades ou redemoinhos. Dobre todos os investidos em Fuga nadando."
      },
      {
        "id": "paus_8_2",
        "nome": "Bigu Tem adicional em",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "testes que incluem Atletismo ngua ou areia fofa, e adiciona em testes que incluem Manufaturas , pois a motricidadna dos dedos foi comprometida. Tartaruga-aruan Sempre que estiver correndo ou saltando em pisos ridos \\(metal, concreto, pedra, sofre em testes que incluem Potncia , devido ao formato instvel das extremidades. 158 I - - B"
      },
      {
        "id": "paus_8_3",
        "nome": "BC A I - BC A I - A A C BC",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "C 159 160"
      }
    ]
  },
  {
    "id": "paus_9",
    "nome": "Montanha",
    "carta": "9 de Paus",
    "valor": "9",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "O sangue engrossa e a circulo se ajusta; oa\\ Infectadoa\\suporta ar rarefeito e frio intenso, mantendo energia e estabilidade mesmo em gran des altitudes.",
    "habilidades": [
      {
        "id": "paus_9_1",
        "nome": "Urubu-Rei No sofre",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "qualquer penalidade por altitudes eleva das ou ar rarefeito, mesmo acima de 3000m. Pode manter esforo fsico moderado por mais tempo sem fadiga."
      },
      {
        "id": "paus_9_2",
        "nome": "Calango-bandeira Pode",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "prender a respiro por at0 minutos mes mo em movimento, mas em climas quentes e secos perde em testes de Inuncia ou Expreo devido rouquido. Tucanu Ao passar mais de 1 hora em ambientes abafados ou com alta umidade, tem a Sagacidade reduzida em um \\(mnimo 0, como se estivesse em constante mal-estar leve."
      }
    ]
  },
  {
    "id": "paus_10",
    "nome": "Pântano",
    "carta": "10 de Paus",
    "valor": "10",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Pele e pulms toleram gases e microrganismos dgua estagnada; o(a) Infectado(a)etecta mo vimentos sutis no brejo, usando o terreno alagado como proteo natural.",
    "habilidades": [
      {
        "id": "paus_10_1",
        "nome": "Guaiamu Ignora penalidades",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "de movimento em terrenos en charcados ou instveis. Pode atravessar até 2 metros de profundidade dgua ou lama sem necessidade de teste."
      },
      {
        "id": "paus_10_2",
        "nome": "Gara-azul Possui adicional",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "em testes que incluem Furtivi dade ao caminhar sobre lama ou folhas alagadas, pois seus passos no fazem barulho. Contudo, sofre adicional em testes que incluam Reao em ambientes fechados, onde o alongamento das pernas prejudica o equilbrio. Sapo-cururu Se for derrubado ou sofrer queda, deve fazer um teste de Potncia ou irofrer um ponto de dano adicional de todos os ataques atm da cena, por instabilidade nas articuls."
      }
    ]
  },
  {
    "id": "paus_j",
    "nome": "Caatinga",
    "carta": "Valete de Paus",
    "valor": "J",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "O organismo do(a) Infectado(a)prende a reduzir funs em longos perodos secos; desperta com chuvas ocasionais e protege-se de predadores com pele espessa e pontiaguda.",
    "habilidades": [
      {
        "id": "paus_j_1",
        "nome": "Rola-bosta Reduz em um",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "ponto todo dano cortante ou perfu rante sofrido por fontes naturais \\(espinhos, facas, garras. Esse efeito no se aplica a armas de fogo ou ataques eneticos."
      },
      {
        "id": "paus_j_2",
        "nome": "Asa-branca A pele",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "do(a) Infectado(a)rotege contra insolo exposio solar extrema por at2 cenas, mesmo sem abrigo ogua. Tem Inuncia reduzida em um \\(mnimo 0, devido à aparncia enrijecida e aspecto vtreo. Tei Em ambientes midos ou com pouca circulo de ar, acumula calor corporal, sofrendo uma penalidade de em testes que incluem Reao as 2 horas. 161 I - - B ,"
      },
      {
        "id": "paus_j_3",
        "nome": "I - - A - C BC I - e BC",
        "custo": "BC",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "A"
      }
    ]
  },
  {
    "id": "paus_q",
    "nome": "Subterrânea",
    "carta": "Dama de Paus",
    "valor": "Q",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "Viso perde relevncia entre os sentidos; pele e ouvido detectam vibrs e correntes de ar em tneis. Oa fectadoa\\rienta no escuro e resiste a connamento e baixa oxigeno.",
    "habilidades": [
      {
        "id": "paus_q_1",
        "nome": "Tatu-canastra Detecta",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 1,
        "efeito": "movimentos ou presenas num raio de 10 metros se estiver tocando o cho com as mos ou s descalos, mesmo na escurido. No identica outros detalhes, somente a intensidade e a distncia."
      },
      {
        "id": "paus_q_2",
        "nome": "Coruja-buraqueira Recebe",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "adicional em testes que incluem Percep o para identicar sons abafados ou ecos subterrneos, mas sofre adicional em testes que incluem Reao relacionados a rudos altos repentinos \\(tiros, exploss, por conta do sistema auditivo hipersensvel. Morcego-de-cauda-livre Ambientes com mltiplos sons sobrepostos mqui nas, motores, grandes multids\\e sobrecarregam. Tem a Sagacidade reduzida em um \\(mnimo 0\\ nesses locais atue se isole."
      }
    ]
  },
  {
    "id": "paus_k",
    "nome": "Tundra",
    "carta": "Rei de Paus",
    "valor": "K",
    "categoria": "Singulares",
    "naipe": "paus",
    "suitIcon": "♣",
    "letter": "I",
    "descricao": "O smbolo representa Nvel de Determina, o smbolo representa Ponto de Determina. O smbolo representa Nvel de Assimila, o smbolo representa Ponto de Assimila. Smbolo da categoria de Assimilao. Carta correspondente no baralho padro. ESQUERDA Custo para adquirir a muta da Assimila. Aspecto da Assimilo DIREITA Texto resumido de cada mutao. O smbolo representa Nvel de Sade, o smbolo representa Ponto de Sade. O smbolo representa um aumento na quantidade de no custo de ativaes ou uma reduão de no resultado de personagens. Sempre que alguma condião reduzir valor pela metade, se o resultado for fra, arredonde para cima. 125 D d E e S s P",
    "habilidades": [
      {
        "id": "paus_k_1",
        "nome": "A ASSIMILAÇÕES EVOLUTIVAS",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 1,
        "efeito": "As ASSIMILAES EVOLUTIVAS representam o a harmonia entre o corpo do(a) Infectado(a)ora evolutiva da Assimila. Elas surgem quando o des naturais sem gerar dor, deformidades ou perturbaes evidentes. Essas mutaes moldam o corpo para melhor reagir ao ambiente, à ameaa ou à necessidade. Cada Infectadoa\\ue manifesta uma Assimilaão Evolutiva veus talentos, instintos ou resistncias adaptados ao ambiente ao seu redor, muitas vezes de forma imperceptvel a olhos desavisados. Em jogo, as cartas de Copas representam essas mudanas. Cada dades sensoriais, capacidades fsicas ou conexes biolgicas. Assimilao Sensitiva A Oa fectadoa\\esenvolve uma percepo intui tiva para criaturas assimiladas e eventos futuros, navegando pelas tenss do ambiente usando o sexto sentido. Sensibilidade Gasta um para sentir a presena de criaturas assimiladas em at0 metros pelo restante da cena. AA Conscincia Mantenha um dado adicional sempre que oa\\ Infectadoa realizar um teste que inclua Percepo. AAA Discernimento Adicione à face de um dado mantido que jenha pelo menos em testes de Ao do\\(a Infectado\\(a. AAAA Prescncia: No comeo da sesso, o(a) Jogador(a)ola dois da dos do tipo que escolher, anotando o resultado para substitu-los por quaisquer dados do mesmo tipo rolados posteriormente por qualquer pessoa ao lon go da sesso de jogo, incluindo oa\\ssimiladora, uma vez cada dado. AAAAA Complicar: Sempre que algum realizar um teste na presena doa fectadoa, você pode gastar um para escolher um dado para ser rolado novamente, subs tituindo o resultado anterior. AAAAAA Vidncia: Oa\\ Infectadoa\\ conse gue prever Crises \\(pág. . No momento em que seria ativada, oa\\ssi miladora\\dia o seu efeito em at4 horas, dando oportunidade para o(a) Infectado(a) adotar contramedidas efetivas que possam cancel-la antes que acontea. Assimilao Reativa 2 Os reexos do(a) Infectado(a)se tornam cada vez mais precisos, reagindo de forma instintiva e asser tiva a perigos ou situs inusitadas. Ligeiro Recebe um ponto em Reao - pode ultrapassar o limite mximo. AA Rpido Sempre que o(a) Infectado(a)ealizar um teste que inclua Reo, você pode usar um para adicionar ao resultado. AAA Preciso Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , anule no resultado. AAAA Algero: Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , substitua qualquer quantidade de por no resultado. AAAAA bil: Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , vocdiciona um ao resul tado. Pode ser ativado em conjunto com Rido acumulando os efeitos. AAAAAA Celeridade: Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao , substitua todos os por pilha de dados. Assimilao Sensorial 3 Os sentidos do(a) Infectado(a)tingem nveis extraordinrios, captando detalhes sutis com preciso. Perceptivo Recebe um ponto em Percep pode ultrapassar o limite mximo. AA Alerta Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , você pode usar um para adicionar ao resultado. AAA Detalhista Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , anule no resultado. AAAA Meticuloso: Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , substitua qualquer quantidade de por no resultado. AAAAA Arguto: Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , vocadiciona ao resultado. Po de ser ativado com Alerta , acumulando os efeitos. AAAAAA Intuitivo: Sempre que o(a) Infectado(a)ealizar um teste que inclua Percep , substitua todos os por pilha de dados. 127 F - A e A C E 3+ B A E 5+ A - , E 7+ 6 1 na F A e A C E 3+ B A E 5+ A - E 7+ 6 1 na Assimilao Vigorosa 4 A resilincia fsica e mental doa fectadoa reforada. Corpo e mente so capazes de resistir a presss e traumas. Resoluto Recebe um ponto em Resoluo - pode ultrapassar o limite mximo. AA Resistente Sempre que o(a) Infectado(a)ealizar um teste que inclua Resoluo , vocpode usar um para adicionar ao resultado. AAA Firme Sempre que o(a) Infectado(a)ealizar um teste que inclua Resoluo , anule no resultado. AAAA Vigoroso: Sempre que o(a) Infectado(a)ealizar um teste que inclua Resoluo , você pode substituir qualquer nmero de no resultado por AAAAA Persistente: Sempre que o(a) Infectado(a)ealizar um teste que in clua Resoluo , adicione ao resultado. Pode ser ativado em conjunto com Resistente , acumulando os efeitos. AAAAAA Inabalvel: Sempre que o(a) Infectado(a)ealizar um teste que inclua Resoluo , substitua todos os por pilha de dados. Assimilao Persuasiva 5 O carisma e a inuncia do(a) Infectado(a) ampliam de forma sensvel, facilitando a comu nico e o convencimento, alm de ampliar seu magnetismo e sua autoridade. Influente Recebe um ponto em Inuncia - pode ultrapassar o limite mximo. AA Persuasivo Sempre que o(a) Infectado(a)ealizar um teste que inclua Inuncia , você pode usar um para adicionar ao resultado. AAA Convincente Sempre que o(a) Infectado(a)ealizar um teste que inclua Inuncia , anule no resultado. AAAA Magntico: Sempre que o(a) Infectado(a)ealizar um teste que inclua Inuncia, você pode substituir qualquer nmero de no resultado por AAAAA Carismtico: Sempre que o(a) Infectado(a)ealizar um teste que in clua Inuncia , adicione ao resultado. Pode ser ativado com Persuasivo , acumulando os efeitos. AAAAAA Majestoso: Sempre que o(a) Infectado(a)ealizar um teste que inclua Inuncia , substitua todos os por pilha de dados. Assimilao Brutal 6 A capacidade do(a) Infectado(a)m empregar fora bruta e gerar acelero é aumentada, alcanando proeza fsica sobre-humana. Forte Recebe um ponto em Potncia - pode ultrapassar o limite mximo. 128 F A e A C E 3+ B A . E 5+ A E 7+ 6 1 na F - A e A C E 3+ B A . E 5+ A E 7+ 6 1 na F A AA Robusto Sempre que o(a) Infectado(a)ealizar um teste que inclua Potcia , vocpode usar um para adicionar ao resultado. AAA Pujante Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , anule no resultado. AAAA Potente: Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , você pode substituir qualquer nmero de no resultado por AAAAA Agressivo: Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , adicione ao resultado. Pode ser ativado em conjunto com Robusto acumulando os efeitos. AAAAAA Devastador: Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia , substitua todos os por pilha de dados. Assimilao Perspicaz 7 O raciocnio e a cognio do(a) Infectado(a)o aprimorados, despertando sua genialidade, revelan do conexs ocultas, padrs complexos e solus brilhantes em meio ao caos. Sagaz Recebe um ponto em Sagacidade - pode ultrapassar o limite mximo. AA Mente Assimilada Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , vocpode usar um para adicionar ao resultado. AAA Perfeccionista Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , anule no resultado. AAAA Solerte: Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , você pode substituir qualquer nmero de no resultado por AAAAA Potncia Mental: Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , adicione ao resultado. Pode ser ativado em conjunto com Mente Assimilada acumulando os efeitos. AAAAAA Genialidade: Sempre que o(a) Infectado(a)ealizar um teste que inclua Sagacidade , substitua todos os por pilha de dados. 129 e A C E 3+ B A . E 5+ A , E 7+ 6 1 na F - A e A C E 3+ B A . E 5+ A , E 7+ 6 1 na Assimilao Regenerativa 8 A capacidade regenerativa do corpo do(a) Infectado(a)mpliada alm dos limites humanos. Resistente Ignora a penalidade do 4 \\(Lacerao. AA Resiliente Pode se Regenerar sem ajuda mdica mesmo quan do reduzido ao 2 \\(Debilito\\o Tempo de Recupero de uma semana. AAA Vigoroso Recebe um adicional em cada AAAA Res taurao: Ao concluir uma Recupe rao, dobre os Regenerados. AAAAA Recu perao: Regenera uma quanti dade de igual oma de Resoluo Potncia as cada cena. AAAAAA Reinte grao: apaz de se regenerar com pletamente em apenas um dia desde que no perca seltimo , incluindo partes perdidas do corpo e sequelas ou cicatrizes. Assimilao Silvestre 9 A conexo do(a) Infectado(a)om a natureza se aprofunda, concedendo habilidades extraordi rias que podem curar, comandar animais ou at modicar ambientes vivos. Sintonia Natural Recebe um ponto em Biologia - pode ultrapassar o limite mximo. AA Cura Verde Pode gastar um para reavivar toda vege ta morta ou severamente danicada que esteja a atinco metros, restaurando seu estado saudvel original. AAA Fotossntese Realiza fotossntese completa que o torna esver de ado. No precisa consumir alimentos. Basta o consumo habitual dgua, contato direto com o solo e exposio à luz solar por duas horas dirias. AAAA Animalismo: Sempre que o(a) Infectado(a) re alizar um teste para inuenciar o comportamento de animais, adicione AA ao resultado. AAAAA Regio Natural: Estabelece um Refgio Vivo ereas naturais que equivale a um Refgio de Nvel 4 \\(pág. \\ortalece com a presena contnua doa fec tadoa. Plantas e animais adaptam o ambiente para conforto, proteo e recupero. Leve em considero a Rego em que se encontra ao investir os pontos de Refgio. AAAAAA Gnese: Gaste todos seus para fazer com que ora e fauna locais cresam violentamente em um raio de um quilmetro por ponto gasto. Enquanto durar a cena, as plantas e animais se movem e obedecem à vontade doa\\Infectadoa. Qualquer teste dora ou fauna rola para cada gasto na ativo e mantm dois dados. 130 F - A S S s S . - E 3+ s - E 5+ - s e - E 7+ - s F - A d - - E 3+ - E 5+ - E 7+ e 2 e Assimilao Opressora 10 A presena do(a) Infectado(a)eixa seus rivais acu ados, hesitantes e mais suscetveis à dominncia. Aproveitador Sempre que o(a) Infectado(a)ealizar um teste que in clua Inuncia , adicione ao resultado se o alvo estiver em posio de inferioridade ou dvida. AA Sugesto Gaste um para forar um alvo hesitante a seguir uma sugesto simples, sem coloc-lo em risco e sem machucar pessoas importantes para ele. AAA Condicionamento As um teste bem-sucedido que inclua Inun cia o(a) Infectado(a)e repetir a mesma frase ou comando para outro alvo da cena repetindo o resultado sem rolar novo teste. AAAA Imposio: Mantenha um dado adicional em testes que inclu am Inuncia em locais paccos. AAAAA Mesmerizar: Ao obter AA ou mais em um teste que inclua Inuncia , pode impor uma condio narrativa ao alvo atm da cena - como intimido, obe dincia, silncio, vergonha ou outra condio que interra no comportamento. AAAAAA Dominncia: Adiciona seus pontos de Expreo à Defesa de seu Refo. Assimilao Esguia J A motricidade do(a) Infectado(a)daptada para interagir de forma mais eciente com o ambiente à sua volta, auxiliando a oculto. Infiltrador Sempre que o(a) Infectado(a)ealizar um teste que inclua Furtividade em ambiente urbano ou cons trudo, adicione ao resultado. AA Pulso Sombrio: Gaste um para anular o resultado em um teste que inclua Furtividade . Role novamente e manten do o novo resultado uma vez por teste. AAA Esguio As executar Ao de Fuga do Conito, se o(a) Infectado(a)\\o for o único alvo vvel de uma ativo de Amea, outro alvo deve ser escolhido. AAAA Subtegio: Oa fectadoa\\recisa de para texito em qual quer teste que inclua Furtividade fora de Conito. AAAAA Auxlio das Sombras: Oa Infectadoa adiciona ace de cada dado de Furtividade mantido ados mantidos de outras Aptids na mesma rola gem no recebem este benefcio. AAAAAA Ofuscao: O\\(a Infectado\\(a adiciona ace de todos os dados em testes que incluam Furtividade. 131 F - A B e - , E 3+ - E 5+ - E 7+ F A - A e - E 3+ A E 5+ B - E 7+ A 131 Assimilao Indomvel Q A perseverana do(a) Infectado(a)upera os seus limites, permitindo que continue lutando mesmo nas condis mais adversas. Flego Raro Adiciona ao resultado em testes que incluam Atletismo com esforo contnuo - resistncia, nata o, escalada, etc. AA Perseverana Gaste um para manter clareza e fora de vontade atm da cena ao entrar no Estado Suscetvel pag. 59, permitindo ao(a) Infectado(a) continuar usando , mesmo que com isso reduza Nvel de Determino e tenha que usar os pontos do Nvel seguinte. AAA Disposio Sempre que realizar um teste que inclua Atletismo mantenha um dado adicional. AAAA Obstinao: Ao obter AA ou mais em um teste de Atletismo Restaura um no m da cena. Mximo de um ponto por cena. AAAAA Irredutvel: Gaste dois para ignorar qualquer penalidade decorrente da reduo do na rodada. AAAAAA Intrpido: Oa fectadoa\\mune a qual quer efeito que geraria penalid des externas ou o impediria de agir normalmente. 132 F A A - e d o d , E 3+ , d E 5+ d S E 7+ Assimilao Primordial K O DNA do(a) Infectado(a)ntegra a mais pura esncia da Assimilo, permitindo-o interagir com a prpria fora evolutiva e com a Assimilo presente nos seres à sua volta. Primal O primeiro utilizado pelo a fectadoa\\m cada cena de Conito é gratuito. AA Supressor Gaste um para anular no resultado de qual quer teste do(a) Infectado(a)m Conito. AAA Subjugar Em cenas de Conito, quando investe pontos em Neutralizar Amea, se o(a) Infectado(a)em maior que o alvo, aumente em AA o resultado. AAAA Proeza: Gasta dois para substi tuir o nvel no Instinto selecionado para o teste pelo seu para denir a pilha de dados rolados. AAAAA Sinergia: Consegue pagar custos de utilizados por aliados. AAAAAA Poder Inesgotvel: No gasta para as prprias ativs. 133 F A e e C - E E 3+ e E E 5+ e E 7+ e ASSIMILAÇÕES ADAPTATIVAS Nem toda transformaivre de custo, mas algumas são tão valiosas que o preo parece justo. As ASSIMILAES ADAPTATIVAS surgem quando a simbiose entre o corpo do(a) Infectado(a)ora da Assimilaão encontram um equilbrio instvel: o ganho é real, mas sustent-lo exige sacrifcios. Essas mutaes aprimoram sentidos, fora, resistncia ou mesmo habilidades incomuns, mas pedem algo em troca - seja uma nova rotina, uma compromete a vantagem obtida. Em jogo, as cartas de Ouros representam essas adaptaes. Seus efeitos podem seteis, mas estão atrelados a condies narrativas e Assimilao Anatmica A Oa fectadoa\\ofre transforms fsicas profundas, moldando seu corpo para combate e deslocamento, porm distorce a alimento e a motricidadena. Presas Aumentadas Gasta um para usar a caracterstica Letal \\(pág. \\o morder. Depois de ingerir carne crua, ignora o custo pelas prximas 4 horas. BB Nadadeiras Gasta um para se des locar debaixo dgua na velocidade normal. Perde um nvel em Furtividade mnimo 0. BBB Guelras Guelras funcionais se formam nas laterais do pes coo, permitindo respirar debaixo dgua, porm consome o dobro dgua. BBBB Braos Alongados: Os bros do(a) Infectado(a)longam, aumen tando seu alcance. Quando investe pontos em Neutralizar Amea, o alvo perde no resultado do turno seguinte. Perde um nvel em Manufaturas mnimo 0. 134 G G B d e - E 3+ -"
      },
      {
        "id": "paus_k_2",
        "nome": "BBBBB Poder de carga",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 3,
        "efeito": "O tronco e os membros permitem carregar o triplo da carga normal e dobra os pontos investidos em Neutralizao de Ameaa. Perde permanentemente todos os nveis em Manufaturas. BBBBBB Alado: Desenvolve asas de queratina orgnica capazes de voo pleno. As de Fuga recebem AA adi cionais. A estrutura das asas im pede o uso de coletes, mochilas ou vestimentas que cubram os ombros ou o trax. Assimilao Cutnea 2 A pele do(a) Infectado(a)a nha novas capaci dades, auxilian do ao mesmo tempo que diculta sua intero com o ambiente. Pele Aderente A pele do(a) Infectado(a)passa a transpi rar com substncias adesivas e mutveis. Pode aderir a superfcies verticais e se mover por paredes ou tetos sem testes que incluam Atletismo . Contudo, re sultados em testes de Fuga correndo so reduzidos em BB Pele Ajustvel A pele se ajusta à ilumino do ambiente, tornando oa Infec tadoa\\ais difcil de perceber ereas escuras ou em sombras. Mantenha um dado a mais em testes que incluam Furtividade em baixa luz. Sofre penalidade de em testes que incluam Expreo sob luz direta. BBB Sentir Vibras A epiderme se torna altamente sensvel, permitin do detectar vibrs e presss em superfcies. Adicione em testes que incluam Percep til. Estmulos inesperados causam res abruptas, re duzindo em testes queincluam Reao BBBB Cheiro Nocivo: Pelo custo de um , a pele do(a) Infectado(a)\\ibera compostos qumi cos que geram uma a seres vivos pelo restante da cena, aumentando em o custo de ativs ou anulando em testes, conforme o caso. O odor liberado provoca uma reduo de em testes sociais do(a) Infectado(a)o atacante afetado por 2 cenas, contando a cena em que foi usado. BBBBB Mudar Corpo: Oa fectadoa\\e controlar pequenas alters de cor, calor ou textura em sua pele. Gaste um para adicionar AA em um teste que inclua Furtividade , disfarce ou atuo corporal por cena. Roupas que cobrem o tronco anulam o efeito. BBBBBB Sentir o Ar: A pele se torna um sistema de absor o sensorial completo. Oa\\ Infectadoa\\etecta sinais eltricos, vars de temperatura e vibrs em um raio de 3 quilmetros. Pode ignorar testes que incluam Percep em situs em que a informo seja ttil, auditiva ou ssmica. A pele queima sob sol direto, levando à perda de trs por hora exposta sem proteo. 135 E 5+ E 7+ - - G - - B - - A . - A - A - A . E 3+ e - P"
      },
      {
        "id": "paus_k_3",
        "nome": "A A E",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "5+ e E 7+ s Assimilao Camalenica 3 Oa fectadoa\\esenvolve camuagem natural, se ajusta ao ambiente e aos outros, mas perde controle sobre impulsos visuais e compromete suas sensibilidades. Camalnico A pigmento da pele do(a) Infectado(a)e se fundir ao ambiente. Adicione em testes que in cluam Furtividade ao se manter imvel. Perde um sempre que sofre queimaduras de sol, mesmo que suaves. BB Mudar o Rosto Oa fectadoa\\e tensionar msculos e des locar cartilagens menores para alterar parcialmente o formato do rosto. Mantm 1 dado adicional em testes para se disfarar. Contudo, sofre penalidade de em testes que incluam Percep quando o sentido testado for audio."
      },
      {
        "id": "paus_k_4",
        "nome": "Camuflagem O corpo",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "do(a) Infectado(a)assa a reagir reexi vamente a padrs visuais externos para se ocultar. Os dados de Furtividade so substitudos por BBCC Viso Perifrica: Os olhos do(a) Infectado(a)altam leve men te para fo ra darbitas aumentando a viso perifrica e podem se virar em dires distintas. Recebe um ponto em Percep que pode ultrapassar o limite mximo e reduz a viso de profundidade, sofrendo uma penali dade de em testes de pontaria que incluam Atletismo ou Armas BBC Malemoncia: O corpo do(a) Infectado(a)assa a reagir a alte rs emocionais, adaptando sua aparncia in conscientemente ao seu humor no momento. Oa\\ Infectadoa adiciona AA em inters sociais, exceto quando esttentando esconder informs, situo em que sofre penalidade de adicional. BBBBAA Invisibilidade: Oa fectadoa\\onsegue gastar um parcar completamente invisvel pelo restante da cena. Oa\\ Infectadoa\\o pode voltar a \\034car visvel antes disso mesmo que deseje. Assimilao Escamosa 4 Escamas cobrem o corpo doa fectadoa, forta lecen do sua resistncia mas atrapalhando a maneira que reage aos seus arredores. Escamoso Escamas reduzem em um o dano cortan te sofrido. Perde em testes que incluam Expreo com pessoas no Assimiladas que desconhecem Assimils. BB Escalador Escamas surgem nas mos e s. Anda ou escala superfciesperas, mantendo um dado adicional em testes que incluam Atletismo . Perde em testes de Furtividade em ambientes urbanos. BBC Escorregadio As escamas se deslo cam e se adaptam melhorando a locomoo em superfcies instveis ou escorregadias. Ao tentar manter estabilidade mantm um dado adicional. Troca de pele a cada ms, sofren do dano dobrado por 24 horas as a troca. 136 G B A - d - A - 2 . E 3+ - - B . E 5+ - - C E 7+ e G - B - A A - BBBC Escamas Reativas: As escamas se endurecem e podem retaliar ao toque, causando um de dano em quem o atacar ou adi ciona para Neutralizo da Amea, conforme o caso. O toque se tornspero, adicionando manifests tteis de afeto. BBBBA Evaso Natural: O corpo se adapta para reagir a ataques e deslo camento. Se alvejado, o(a) Infectado(a)causa duas ao atacante, aumentando em o custo de suas ativs ou anulando AA do resultado, conforme o caso. BBBBAA Imunidade ao Calor: As escamas se aprimoram e so capazes de absorver calor ou luminosidade. Oa fectadoa\\mune a qualquer dano trmico \\(fogo, calor, abraso..., mas se torna reluzente sob ilumino articial, sofre uma penalidade de AA em testes de Furtividade nesse contexto. Assimilao Óssea 5 Muts no sistemsseo doa fectadoa, alterando sua estrutura e composio para exceder os limites do ser humano comum, porm a peculia ridade de sua anatomia traz novos desaos. Ossos Reativos Espculos sseos brotam da pele. Sempre que sofre dano de um golpe corpo a corpo, causa um ponto de dano ao agressor. Contudo, sofre uma penalidade de em testes que incluam Expres o com as protuberncias expostas. BB Maleabilidade: As articuls do(a) Infectado(a)or nam hipermveis, capazes de se dobrarem engulos incomuns. Mantenha um dado adicional em testes que incluam Furtividade Contudo, sofre penalidade de em testes que incluam Atletismo que envolvam postura ou equilbrio."
      },
      {
        "id": "paus_k_5",
        "nome": "Lminas Ósseas O corpo",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "projeta lminasseas nos antebraos ou joelhos. Adiciona em testes de ataque corpo a corpo com mas ou Atletismo . Contudo, adiciona ao resultado de testes com Medicina ou Biologia usados no corpo doa fectadoa. BBBC Presas de Mamute: Oa fectadoa\\ria presas de mamute. Em Con ito adiciona e reduz uma no resultado de testes para Neutralizar Amea. BBBAA Exoesqueleto: Por trs o(a) Infectado(a)pode, ato nal da ce na, estender e projetar seus ossos para fora do corpo, fazendo a funo de exoesqueleto. Fontes de dano cortante ou perfurante \\(incluindo balas de armas de fogo de atdio calibre\\o ignoradas nesse tempo, perodo em que o(a) Infectado(a) no pode mover sua mandbula, impossibilitado de falar. BBBBAA Gigante: Por quatro pontos de Assimilo , oa fecta do\\(a pode dobrar de tamanho, ganhando fora e agilidade sobre-humanas atm da cena. Todas os testes fsicos do(a) Infectado(a)antm dois dados adicionais, mas adiciona a todos os testes com Furtividade e/ou Percep durante o efeito. 137 E 3+ 1 - A C a E 5+ - P CC E 7+ G - B A - - . A A Ar - C E 3+ - A B E 5+ e E 7+ e -"
      },
      {
        "id": "paus_k_6",
        "nome": "Assimilao Gastrointestinal",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "6 O sistema digestivo do(a) Infectado(a)e consumir ampla variedade de nutrientes, mas exclui a dieta humana, o prazer na alimento e pode gerar desconfortos. Salivacida O sistema digestivo do(a) Infectado(a)e con sumir qualquer matria orgnica. O odor de seus idos estomacais causa desconforto, gerando uma penalidade de em testes que incluam Inuncia BB Ruminante Estmago segmentado permite ao(a) Infectado(a) ar zenar alimento para atma semana, mas precisa ruminar as cada refeio. BBB Estago Restaurador Regenera um por re feo completa, mas no consegue comer comida processada. BBBB Jato ido: Oa fectadoa\\e gastar um de seu resultado em Ao para expelir ácido digestivo em um alvo, causando uma , aumentando em o custo de suas as ativs ou reduzindo em os resultados obtidos em testes, conforme o caso. Este efeito dura uma rodada por doa fectadoa. A saliva do(a) Infectado(a) ida e causa queimaduras, mesmo quando no hnteno. BBBBB Imunidade Intoxicao: Oa\\Infectadoa\\o sofre nenhum tipo de intoxicao ou envenenamento, porm no sente prazer em refeis, mesmo que especiais - oa\\ Infectadoa\\o Restaura Determino co mendo algo raro ou que goste muito, como para outros personagens. BBBBBB Gluto: Oa fectadoa\\e se alimentar de qual quer coisa que consiga mastigar e engolir. Se car um dia inteiro sem comer sofre grave desconforto estomacal e perde um ponto de Determinao por hora. Assimilao Respiratria 7 Aprimora o controle respiratrio permitindo que o(a) Infectado(a)obreviva em ambientes hostis, mas perturba a comunico e amplica res sensoriais. Pulmo Grosso Respira ar rarefeito, fuma ou detritos sem pena lidades, mas adiciona em testes que incluam Furtividade , pois sua respiro é ruidosa."
      },
      {
        "id": "paus_k_7",
        "nome": "Flego Estendido Prende a",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "respiro por at5 minutos sem realizar testes. Odores fortes ou ataques ao olfato resultam em perda de um ponto de Determino BBC Sopro Poderoso Gasta um ponto de Assimilo para expirar com grande presso torica. Empurra trs metros ou cobre de poeira uma Amea, mesmo sem cau sar dano, adicionando AA para Fuga no Conito. Sempre fala de forma estrondosa, reduz de seus testes sociais com Furtividade que envolvam a voz, como sussurrar ou falar discretamente. BBBB Flego Inumano: Com uma inspiro profunda aumenta sua tole rncia ao estresse fsico. Pode Agir por Instinto sem custo de Assimilo. Sofre penalidade de um dado mantido em testes que envolvam Conhecimentos atnal da cena. 138 G B - B . ma s E 3+ e e A P"
      },
      {
        "id": "paus_k_8",
        "nome": "A E E",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "5+ d - E 7+ - d G B - C d . e - B E 3+ - BBBBB Flego Reparador: O controle respiratrio restaura o equilbrio psi colgico. Ao perder pode perder no lugar - se aplica apenas para perda, no para usos ativos de BBBBAA Flego Infinito: Pulms do(a) Infectado(a)voluem. Oa fec tado\\(a sobre vive sem ar por tempo indenido. Dobra qualquer efeito de veneno ou intoxico por vias areas. Assimilao Termorreguladora 8 O corpo do(a) Infectado(a)egula calor com preci so letal, alterando o ambiente ao redor, mas exige cautela com toques, desgastes e equilbrio trmico. Resistncia Trmica Temperatura corporal controlada. Frio ou calor moderados no o afetam, mas sua sudorese é constante e ácida, provocando irrito em quem o toca. Contato fsico prolongado com outra perso nagem \\(ex: imobilizs, transporte ou socorro\\ o faz adicionar em todo teste atm da cena \\(no cumulativo. BB Conduzir Calor Oa fectadoa\\bsorve parte do calor do ambiente. Aquece objetos ou pes soas ao toque, impede hipotermia de personagens ou reduz a temperatura de alimentos. Sua Regenero de re duzida pela metade sem fontes de calor para absorver."
      },
      {
        "id": "paus_k_9",
        "nome": "Gerar Calor Libera pulsos",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "de calor. Gastar um aumen ta temperatura ambiente, penalizando em por fatiga todos os presentes na cena nos testes que incluam Resoluo ou Potncia . Ou aumentam em o custo das Ativs de Amea."
      },
      {
        "id": "paus_k_10",
        "nome": "Sangue Quente",
        "custo": "BBBA",
        "custoSimbolos": {
          "A": 1,
          "B": 3,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "O sangue aquece e acelera a circulo, me lhoran do reexos. Gastar um permite manter dois dados adicionais em testes que incluam Reao . Isso sobrecarrega o corpo fazendo-o perder um em s fsicas atm da cena. BBBBA Exala Vapor: Oa fectadoa\\mite vapor constante, ofuscando viso dos adversrios. Ataques de longo alcance que mirem alvos nrea sofrem duas , aumen tando em o custo de ativs ou perdendo AA dos resultados, conforme o caso. Ataques de longo alcance a partir drea afetada tamm sofrem duas BBBBBB Esquentar/Esfriar Regio: O controle e converso de temperatura atingem seu pice. Gastando todos os , pode-se alterar a temperatura de toda uma rego. Cada ponto de investido dessa maneira altera a temperatura em 3 graus Celsius \\(3 C\\ara mais ou para menos. 139 E 5+ d e d . E 7+ - G - B - C - s - e a A C E 3+ - e d E 5+ a P - CC P . E 7+ e e o Assimilao Neural 9 Oa fectadoa\\ra sinapses hiperativas que decifram padrs e ameas com preciso inumana, à custa do descanso, do afeto e da criatividade espontnea. Pulso Mental A resposta cognitiva do(a) Infectado(a)primora. Ao gastar um pode repetir um teste que inclua Conhecimentos, mantendo o segundo resultado. Contudo, a sobrecarga sensorial causa insnia - sua Recupero no Restaura se no estiver em ambiente isolado, silencioso e escuro por um descanso de ao menos 6 horas. BB Prever Dano Reexos involuntrios que o zem prever padrs repeti tivos. Ao ser alvejado por um segundo efeito danoso, reduz o dano sofrido em um ponto. Perde um se estmulos visuais ou sonoros simultneos esto em cena."
      },
      {
        "id": "paus_k_11",
        "nome": "Prever Ameaa O crebro",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "estto acelerado que antecipa e atrapalha uma Amea durante o Conito. Em seu turno, gaste um e escolha Reao ou Sagacidade como o Instinto da rolagem. Role seu teste e reserve os resultados, cada pode anular e cada pode anular outra no resultado da Amea. Sua Ao se resolve antes da Amea com os pon tos restantes, se houver. BBBB Sintonia Mental: Prevê possveis falhas em As de outros Infecta dos. Gastar um adiciona ao resultado do teste de um aliado fora de Conito dando-lhe con selhos. As previss tornam a convivncia difcil, gerando penalidade de nos testes que incluam Inuncia ou Expreo BBBBA Viso Mental: Ao obter AA ou mais em um teste de Conheci mento, permite adquirir uma informo vital sobre o tema em questo. Essa informo é convel e vlida por toda a campanha. A lgica reduz a plasticidade dos pen samentos - recebe adi cional em rolagens criativas ou improvisadas. BBBBAA Viso Verdadeira: O crebro alcana hiperco necti vidade dando acesso a informs do ambiente e dos prprios instintos. Per mite pedir uma informo oculta ao\\ssimiladora\\ por cena gastando e no precisa de testes. Profundidade, preciso e relevncia da infor mo da Aventura aumentam a cada ponto gasto. 140 G B e d fa - d e A"
      },
      {
        "id": "paus_k_12",
        "nome": "B - E",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "3+ - e B - C . E 5+ - - C - E 7+ - - e - Assimilao Cardiovascular 10 Oa fectadoa\\onsegue controlar seu coro ao extremo, melhorando sua resposta a crises, po rm pode passar por instabilidades ao longo do dia. Sangue Frio A circulo se adapta a situs de risco extremo. No sofre penalidades em situs de tenso, medo ou risco. Sofre penalidade de em testes que incluam Manufaturas pela sensibilida de reduzida. BB Transe A circulo controlada permite Restaurar o dobro da quantidade normal de em toda Recupera o em que o(a) Infectado(a)iver sua Sade completa."
      },
      {
        "id": "paus_k_13",
        "nome": "Sangue Furioso O sangue",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "retece os msculos com fora explosiva. Gaste um para manter dois dados adicionais em testes que incluam Potncia ou Atletismo . Perde um nm da rodada. BBBB Fingir Morte: Reduz o \\035uxo sanguneo quase parando o corao por até 5 minutos. Uma dieta pobre em ferro considera as penalidades de como um Nvel inferior. BBBBC Sangue Regenerativo: uxo sanguneo direcionado permite regenera o localizada. Ao gastar um mantm um dado adicional e Regenera um . Quando o \\034zer, oa\\ Infectadoa\\o pode anular em seus resultados de nenhuma forma. BBBBAA Sangue Potente: O sistema cardiovascular entra em estado de hi peruxo. Gaste todos os para manter um dado adicional por ponto gasto em As fsicas pelo restante da cena. 141 G - B B - d - e s E 3+ S E 5+ - d s C E 7+ - e Assimilao Fitomrfica J Fuso com o mundo vegetal transforma o corpo do(a) Infectado(a)em raiz, escudo e fonte de cura, desde que jamais perca o contato com o solo. Sintonia Verde Oa fectadoa te a vida vegetal ao seu redor. Ao gastar um sente a presena, tipo e condio de plantas num raio de 30 metros, desde que esteja descalo ou com os pés nus no solo. BB Casca Grossa Casca vegetal se forma sobre a epiderme, aumen tando em um a Resoluo pode ultrapassar o limite mximo. Sofre dano dobrado de queimadura \\(in cluindo fogo, calor extremo, frio extremo ou ácido. BBB Fotorreceptores Pelos corporais se tornam folhas e passa a realizar fotossntese. No precisa consumir alimentos. Basta o consumo habitual de gua, contato direto com o solo e exposio à luz solar por duas horas drias. Perde um anal do dia se nzer. BBBB Raes: Ao repousar, de seu corpo nascenas razes por onde se extrai gua e nutrientes do solo man tendo estabilidade mesmo em terrenos difceis. Dormir sem contato direto com o solo impede de Restaurar BBBBB Curar o Solo: Reduza um completo para nutrir um bioma local, regenerando parte dora: remove contamins e restaura o solo criando conexo permanente e um vnculo emocional com o local. Testemunhar a degrado de um bioma conectado causa perda de um BBBBBB Cura Comunal: O corpo assume propriedades vegetais. Gaste dois para converter o terreno num raio de 20 metros em um ambiente regenerativo. Aliados que tocarem o solo Regeneram um por rodada durante a cena. Mortos nesse ambiente fazem suas razes se espalharem criando nova vegeto local com o dobro da biodiversidade original - uma marca permanente de sua existcia. Assimilao Quimiorreceptora Q O olfato do(a) Infectado(a)volui, possibilitando que leia rastros, mentiras e histrias qumicas, mas torna o mundo um tormento sensorial. Faro Apurado O olfato sofre muts e se expandem por recep tores epidrmicos. Identica substncias qumicas simples e percebe odores em nveis residuais, incluindo feromnioslcool ou putrefa o. Essa sensibilidade causa desconforto e perda de um se passar mais de 5 minutos exposto a odores intensos. BB Farejar Toxinas O organismo distingue compostos orgnicos detec tando agentes txicos ou contaminantes antes de ingeri-los, toc-los ou inal-los. Essa sensibilidade impede o consumo de comidas com cheiro acen tuado, inclusive preparos bem temperados. Ingerir esses alimentos naltimas 12 horas impede a Restauro de"
      },
      {
        "id": "paus_k_14",
        "nome": "Farejar Rastros Analisa",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "rastros e identica marcadores qumicos residuais. Ao testar Furtividade Sobrevivncia ou Engenharia , adicione AA ao analisar um local onde algo foi movido. Testes que incluam Percep sofrem penalidade de em novos ambientes, pois essas informs novas reduzem a ateno em outras coisas. 142 G B e - - d E 3+ - d . E 5+ S d . E 7+ e s G B - d - - d . , B BBBC Farejar Sentimentos: Detecta alters hormonais, percebendo medo, desejo, repulsa, hesito ou mentira baseado em alters qumicas. Gasta um para detectar nuances ou intens emocionais do alvo. Adicione seus dados de Percep a testes que incluam Expres o ou Inuncia com este alvo. Sofre penalidade de em testes do mesmo tipo se realizados com mais de 5 pessoas no ambiente pela mistura de odores. BBBBB Secrs: Desenvolve secres cutneas. Podmarcarma trilha, objeto ou personagem para seguir o odor pelas prximas 24h, mesmo sem linha de viso e a longas distncias que pode ser notado por criaturas com faro apurado, penalizando em AA testes que incluam Furtividade contra essas criaturas. BBBBCC Farejar Psicometria: O sistema quimiorreceptor se integra completa men te com sua funo cognitiva. Gaste trs parler\\224 o estado qumico de qualquerea, estrutura, objeto ou cadver, recebe uma revelo precisa do(a) Assimilador(a)obre o passado do alvo - inclusive fatores biolgicos ocultos, no revelados em testes convencionais. Essa conexo e a percepo que tudo se degrada gera penalidade de BB em testes que incluam Resoluo Assimilao Metablica K Um metabolismo fora de controle gera fora, cura e resistncia, mas cobra energia constante e consome o corpo do(a) Infectado(a)e dentro para fora. Metabolismo Acelerado O metabolismo opera de forma acelerada. Ao Regenerar Sade , Recupera um ponto adicional. Precisa consumir o triplo de calorias drias ou perde um ponto de Sade por dia. Metabolismo Afiado Converte gordura e msculos em energia. Mantm um dado adicional em As de de Reao Potncia ou Resoluo fsica. Penalidade de adicional em testes que envolvam Conhecimentos."
      },
      {
        "id": "paus_k_15",
        "nome": "Metabolismo Regenerativo",
        "custo": "BBA",
        "custoSimbolos": {
          "A": 1,
          "B": 2,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "Gaste dois para acele rar a Recupero. Rege nera quatro e sofre penalidade de em testes fsicos atnal da cena. Pode ser ativada uma vez por cena e no funciona em Conito. BBCC Imunidade Metalica: Resiste a condis extremas \\(hixia, envenena mento leve, temperaturas, tornando-o imune a elas. Necessidade permanente de ingesto de sais e eletrlitos, no consumi-los diariamente gera uma penalidade cumulativa de por dia em todos os testes. BBBBB Metabolismo Eficiente: Induz breves surtos hormonais que o tornam mais eciente. Gaste dois para manter dois dados adicionais em teste fsico. As a Ao, perde um para cada mantida no resultado. BBBBBB Metabolizar Instintos: Atinge domnio total sobre susiologia. Gaste todos os e distribua da maneira que pre ferir entre Potncia Reao e/ou Resoluo nvel desses Instintos no pode ultrapassar seu . Sofre dano de um por rodada atue desative o efeito. 143 E 3+ e - C E 5+ E 7+ - e . G B s s BC , C d - s A E 3+ - B E 5+ e s C E 7+ e - , . O E s A evolum processo que leva geraes por uma raz. Tentar forar sua aceleraão pode gerar aberraes evolutivas e mutaes imperfeitas. As ASSIMILAES INOPORTUNAS são as que mais destacam a incom preensão de como o parasita assimila e evolui. As Assimilaes aqui apre sentadas trazem situaes inoportunas ao fectadoa, mas de alguma forma o parasita entende que esse é o caminho mais seguro para ele, seu hospedeiro, se adaptar. As Assimilaes aqui apresentadas sempre trazem consigo desconfortos ao fectadoa, seja na aparncia ou na nova forma de viver imposta a ele. No sistema de jogo, as cartas de Espadas representam essas mutaes. Seus efeitos Assimilao Atrofiante A Msculos e tends denham; o corpo doa  fectadoa\\ove em esforo contido, aprenden do a sobreviver com menos, sempre à beira de ruir. Rigidez Muscular Um processo degenerativo faz com que oa fec tado\\(a sofra rigidez muscular que penaliza em em testes que incluam Potncia CC Rigidez Articular A progresso da Assimilo gera rigidez nas ar ticuls e encurtamento dabras musculares, limitando a capacidade de movimentos contnuos. Sempre que o(a) Infectado(a)ealizar um teste que inclua Potncia ou Atletismo em açs como corrida, escalada ou nato, sofre uma penalidade de no resultado. Anulando Presses Quando o(a) Infectado(a)lcana um momento de Clareza de Prosito pag. 62, ele pode optar por anular uma associada a uma muto da Assimilo Inoportuna. Uma vez removidas todas as de uma mesma muto, seus efeitos negativos cessam. Na maior parte das vezes, apesar dos efeitos negativos se encerrarem, as muts fsicas que o corpo sofreu ainda se mantm, sendo uma prova da diculdade que foi vencida. AVISO Assimils Inoportunas representam algum grau de sofrimento ao(a) Infectado(a) por esncia, so diculdades a superar. Assi milo RPG é um jogo e no deve permi tir que o sofrimento de Infectados passe a jogadores , portanto é importante que o ambiente seja confortvel e acolhedor para que, em caso de gatilhos e sangramentos, o(a) Jogador(a)enha abertura para pedir uma narro mais cuidadosa, dando uma oriento ao\\arradora. A Sesso Zero ver pag. 231\\e ajudar a garantir que nenhum gatilho seja acionado e, caso alguma Assimilo caia em um ponto sensvel, no tenha medo de substitu-la ou alter-la. 144 ASSIMILAÇÕES INOPORTUNAS - - H H - - C - B . - A"
      },
      {
        "id": "paus_k_16",
        "nome": "C - - Nervos Atrofiados O",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "processo degenerativo inicial da Assimilo atinge termins nervosas perifricas. Sempre que o(a) Infectado(a)ealizar um teste que inclua Reao para reagir a estmulos rpidos, sofre uma penalidade de no resultado. Digesto Ineficaz A atroa atinge o sistema digestivo doa fecta do\\(a, fazendo com que precise comer constante mente \\(mnimo de 3 vezes por hora\\m pequenas quantidades ou sua prxima fase de Recupero no terfeito. Se o(a) Infectado(a)ngere pors maiores de alimento, tudo que foi ingerido é regur gitado e perde um e um Atrofia Muscular A atroa gera uma perda signicativa de resistn cia. Sempre que o(a) Infectado(a)alhar em qualquer teste que inclua Potncia ou Resoluo , sofre um ponto de dano à Sade por mantida. Falncia A falncia atinge nvel sistmico que fra giliza todo o corpo doa fectadoa. Todo dano fsico e todas as penalidades de so dobrados contra ele. Assimilao Neuroptica 2 Nervos disparam sinais confusos: dor fantasma, tremores e reexos tardios tornam o corpo doa\\ Infectadoa\\ma marionete de si mesmo. Debilidade A Assimilo danica o equilbrio eltrico dos neurnios motores doa fectadoa. Sempre que realizar testes que incluam Atletismo , sofre uma penalidade de no resultado. Inabilidade A degenero nervosa re duz a adaptabilidade do controle motono. Sempre que o(a) Infectado(a)ealizar testes que incluam Manufaturas Erudio ou Expreo , sofre uma penalidade de no resultado. Tremores A instabilidade neuromuscular gera tremores invo luntrios sob estresse. Perde um adicional por mantida em qualquer teste. Desorientao A neuropatia afeta o senso de oriento pacial. Sempre que o(a) Infectado(a)ealizar testes que incluam Percep ou Sobrevivncia envolvendo distncia ou direo, sofre uma penalidade de AA Fragilidade A progresso da falha neural com pro mete a resis tncia corporal, amplicando a percepo da dor. Sempre que o(a) Infectado(a)ofrer dano fsico direto, perde um . Caso o dano reduza seu perde dois Inaptido A falncia nervosa atinge estgio crtico. Durante Conitos, todas as As do(a) Infectado(a)ofrem penalidade de 145 CCC A CCCC - - - d s . CCCCC s"
      },
      {
        "id": "paus_k_17",
        "nome": "CCCCCC S H C A CC -",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": ", B CCC - d"
      },
      {
        "id": "paus_k_18",
        "nome": "CCCC es -",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": ". CCCCC - d S , d . CCCCCC A e B . Assimilao Devoradora 3 O metabolismo exige alimento constante; se nega do, devora as reservas internas, corroendo a carne, a pacincia e o foco doa fectadoa. Coeficiente Calrico A Assimilo altera o metabolismo doa fec tado\\(a, exigindo constante ingesto de matria orgnica. Sempre que passar mais de quatro horas sem comer, sofre uma penalidade de em todos os testes ataciar a fome. Ignorcia A necessidade alimentar afeta a cognio. Se estiver hais de duas horas sem comer, o(a) Infectado(a) sofre uma penalidade de sempre que realizar testes que incluam Conhecimentos. Desarticulao O instinto predatrio se intensica. Se estiver h mais de duas horas sem comer, o(a) Infectado(a) sofre uma penalidade de adicional em qualquer teste que inclua Inuncia Apetite Corrosivo A degrado fsica avana. Oa fectadoa\\rde um se passar mais de seis horas sem ingerir poro maior que cem gramas de alimento orgnico. Perde um ponto adicional a cada hora sem se alimentar depois das seis primeiras. Apetite Vacilante A assimilo do sistema digestivo atinge estgio crtico de inecincia no consumo alimentar. Se oa fectadoacar um dia inteiro \\(24 horas\\m comer, perde todos os seus se tornando Suscetvel ia Terrvel O controle sobre o apetite enfraquece. Caso n tenha se alimentado por duas cenas inteiras, o(a) Infectado(a)rde o controle para a fome desde o incio da terceira cena. Se isso acontecer, qualquer Ao que o(a) Infectado(a)entar que no vise exclusivamente a ingesto de matria orgnica serolada com Resoluo como o Ins tinto selecionado. Oa fectadoa\\rde um para cada sempre que o \\034zer. As saciar a fome o(a) Infectado(a)olta para o controle doa\\ jogadora\\recisa lidar com as consequncias de seus atos. Assimilao Secretora 4 Glndulas hiperativas liberauidos e odores; funcionam como defesa instintiva, mas denunciam a presena do(a) Infectado(a)fastam seus aliados. Mal Odor O corpo do(a) Infectado(a)assa a secretar constan te mente uma substncia pegajosa e de odor forte, mesmo em repouso. Sempre que o(a) Infectado(a) realizar testes que incluam Expreo em ambientes fechados ou com pouca ventilo, sofre uma pe nalidade de Inchao Debilitante A pele do(a) Infectado(a)umula gordura e umidade, tornando difcil o manuseio de objetos delicados. Sempre que realizar testes que incluam Manufaturas ou Armas para manipular armas de fogo, sofre penalidade de Escorregadio A secreo constante forma ulme escorregadio em sua pele, com prometendo equilbrio e tro. Sempre que realizar testes que incluam Atletismo em superfcies instveis ou escorregadias, sofre uma penalidade de Fragi lidade Trmica A presena da secre interfere na regulo trmica. Sempre que o(a) Infectado(a) estiver em ambientes extremos \\(calor ou frio intensos, dobre a penalidade aplicada. 146 H - C - A CC A CCC C . CCCC s CCCCC d , . CCCCCC - d E H C - - A . CC A . CCC - A . CCCC - Inflamvel A secreo do corpo do(a) Infectado(a)orna ina vel, fazendo com que qualquer contato com fogo cause um ponto de dano à Sade para cada restante do(a) Infectado(a)erando esses pontos, deixando-o livre da secreo pelo restante da cena. Bufotoxina A secreo de seu corpo é txica. Qualquer toque causa um de dano. Dormir no mesmo cmodo fechado que o(a) Infectado(a)xige de qualquer outra personagem um teste de Resoluo com Medicina que tenha pelo menos AA ou perde um completo. Assimilao Calcificante 5 Placas endurecidas formam ossos ridos; roubam mobilidade, impondo rigidez crescente, atrapa lhando a agilidade doa fectadoa. Endurecido A Assimilo endurece ligamentos e tends de forma irregular. Sempre que o(a) Infectado(a)e alizar testes que incluam Furtividade ou Atletismo em açs que exijam leveza ou equilbrio, sofre uma penalidade de Descoordenado Pequenas formsseas irregulares se acumulam em articuls e regis mveis. Sempre que oa\\ Infectadoa\\ealizar qualquer Ao com mltiplos movimentos corporais sucessivos - saltar e correr, atacar e se mover, levantar e atirar \\(...\\ofre pe nalidade de por aço adicional, alm dos custos normais da Ao. Hesitante A calcico avana para a coluna, limitando mo vimento. Sempre que o(a) Infectado(a)ealizar testes para Fuga, cancele metade dos mantidos, arredondando para cima. Travado A progresso da Assimilo causa episios de travamento articular. A cada mantida em tes tes de Potncia ou Reao em Conito, aumente no mesmo valor a quantidade de necesrios para a Fuga doa fectadoa. Combalido As articuls do(a) Infectado(a)ornaram to ri das que todos seus testes fsicos substituem os que seriam rolados por Condrocalcinose A calcico atinge grau to severo que oa fec tadoa\\ofre uma penalidade de adicionais em todos os testes fsicos. 147 CCCCC e CCCCCC 1 S H - C - B . CC - A CCC - A CCCC C - A CCCCC 1 6 . CCCCCC - CCC Assimilao Fotossensvel 6 Luz e claridade tornam-se agressivas; pele e olhos ardem, empurrando o(a) Infectado(a)ara sombras e isolamento. Viso Sensvel A Assimilo altera a pigmento e sensibilidade dos olhos doa fectadoa, tornando-os incapazes de se adaptar bem à claridade. Sempre que oa\\ Infectadoa\\stiver exposto à luz intensa, sofre penalidade de em testes que incluam Percep Pele de Vampiro A sensibilidade comea a reagir negativamente à rado solar. Sempre que o(a) Infectado(a)assar mais de trinta minutos sob luz solar direta, perde um e um Enxaqueca A fotossensibilidade provoca enxaquecas severas. Sempre que o(a) Infectado(a)assar uma cena in teira em local iluminado, no Restaura em sua prxima Recupero. Viso Sensvel As pupilas do(a) Infectado(a)o conseguem mais se adaptar rapidamente. Sempre que sair de um ambiente escuro para um iluminado ou vice-versa, sofre uma penalidade de AA em todos os testes nas primeiras rodadas. Viso Curta A Assimilo afeta a percepo de contraste profundidade. Oa fectadoa\\ofre penalidade permanente de em todos os testes de ataque de longo alcance. Viso Noturna Oa fectadoa\\apaz de enxergar na auncia total de luz. Qualquer luz é capaz de ofusc-lo, forando-o a fazer qualquer teste com o Instinto de Percep e impondo penalidade de AA ao resultado. Assimilao Litodrmica 7 A pele transforma-se em uma mistura met lica; enfraquece sua resistncia, atrapalha sua intero e em ltima instncia afeta atmesmo o sangue do(a) Infectado(a). Afasta Animais A infeco mineral se intensica, alterando a bio qumica supercial da pele doa fectadoa. Um odor ferroso passa a exalar de seu corpo, pro vocando res defensivas nos animais ao redor. Qualquer teste que envolva intero com animais sofre uma penalidade de Ossos Fgeis Cristais minerais comeam a se formar nos ossos doa\\Infectadoa, criando salincias visveis em partes do corpo. Essas forms comprometem exibilidade e a capacidade de absoro de impactos da pele, fazendo com que todo dano de impacto contra o(a) Infectado(a)ja aumentado em um ponto. Eletrossensvel As estruturas cristalinas tornam-se um condutor eltrico e comprometem o funcionamento das glndulas sudorparas, dicultando a regulo trmica. Sempre que o(a) Infectado(a)ofrer dano eltrico, o valor do dano é dobrado. Sempre que sofrer dano por calor ou queimadura, perde tamm um Carapaa Disforme As forms minerais atraves sam a derme, provocando dor contnua e extrema sensibilidade ao contato rido. Oa fecta doa o pode usar peas de vesturio estruturadas ou armaduras ridas - como coletes, trajes de conteno ou qualquer equipamento similar. Alm disso, caso no durma sobre uma superfcie macia, sua prxima Recupera o no terfeito. 148 H C B . CC d s . CCC - d CCCC CCCCC e A CCCCCC H - C - A . CC CCC d . CCCC - - Muco Oxidante O corpo do(a) Infectado(a)assa a liberar resduos oxidados pelas forms minerais, secretando um muco que enferruja qualquer equipamento ou artefato metlico em contato com o corpo doa  fectadoa\\r uma cena completa, reduzindo um nvel de Qualidade. Adicionalmente, sempre que estiver segurando um equipamento metlico que no seja um artefato e gastar um , qualquer mantida no resultado reduz um nvel de Qualidade do equipamento. gado Estragado A infeco mineral é Assimilada ao sangue, brecarregando o fado. Oa fectadoa\\ precisa fazer tratamento semanal com sangria ou desenvolverirrose heptica. Caso desenvolva a doena o(a) Infectado(a)rde um por semana atue fa um transplante de fado que exige tratamento cirrgico com o teste de Medicina de pelo menos AAAAA Assimilao Entorpecida 8 Os sentidos se arrastam, amortecidos; proteo contra a dor que embota a reo do(a) Infectado(a) e distorce sua oriento. Agorafobia A Assimilo afeta as conexs entre os nervop ticos e o crebro. Oa fectadoa\\ofre percepo distorcida de movimento e contraste em ambientes amplos ou abertos. Sempre que realizar testes que incluam Percep ereas externas ou grandes espos, sofre penalidade de Sensibilidade Auditiva A audio do(a) Infectado(a)orna aguda e sensvel. Qualquer som repentino ou alto pode provocar vertigem ou desoriento. Sempre que estiver exposto a rudos intensos exploss, sirenes, gritos, perde um Sentidos Sobrecarregados Os sentidos do(a) Infectado(a)obrecarregam ao mes mo tempo. Se sofrer simultaneamente exposi o a mltiplos estmulos sensoriais intensos, sofre uma penalidade de em todas as As. Desorientao Aguda O desgaste nos sentidos faz com que oa fecta do\\(a sofra uma penalidade de adicional ao re sultado de testes que incluam Percep ou Reao Devaneios O crebro passa a gerar alucins tteis, visuais e sonoras espontneas. Uma vez por sesso de jogo, em momentos de grande tenso, o(a) Assimilador(a) pode introduzir um estmulo falso, dicultando a Ao doa fectadoa, com isso reduzindo em AA o resultado do teste. Oa\\ssimiladora\\eve descrever a cena com as iluss da alucino e em seguida o que de fato aconteceu. Dessensibilizao Aguda Oa fectadoa\\rde 85% de todos os sentidos, perdendo todos os nveis em Percep na Ficha de Infectadoscando com zero. Esses nveis no podem ser comprados novamente e sretornam se forem anuladas todas as dessa muto atravs de Clareza de Prosito. Toda rolagem que inclua Percep sereita se houver outra Aptido selecionada for necendo dados para a rolagem, do contrrio falha automica. 149 CCCCC - e"
      },
      {
        "id": "paus_k_19",
        "nome": "CCCCCC so S",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": ". H C - A . CC d . CCC - A CCCC - C - . CCCCC CCCCCC C - Assimilao Aberrante 9 Tecidos e órgos redundantes surgem sem harmo nia; aumentam o consumo e reduzem a ecincia dasiologia do(a) Infectado(a). Anomorfia O corpo do(a) Infectado(a)esenvolvrgos e tecidos desnecessrios em uma busca desesperada por evoluo. A mormo afeta um de seus Ins tintos à escolha doa\\ogadora, reduzindo em um ponto o Instinto escolhido na Ficha de Infectados. Escolha um Instinto no qual tenha pelo menos dois pontos. Pernas Disformes Mormo nas pernas causa perda de mobilida de. Em cada Conito, remova o primeiro que investir em Fuga. Hipersensibilidade A Assimilo afeta as termins nervosas, tor nando-as hipersensveis ao toque. Sempre que oa\\ Infectadoa\\or tocadrmemente ou sofrer dano, perde um Recuperao Debilitada Orgos redundantes drenam recursosiol gicos. Sempre que o(a) Infectado(a)tivar uma Recupero, restaura apenas metade dos arredondado para cima. Se jiver outra penalidade que afete a Recupero, apenas a mais severa deve ser aplicada. Descoordenao Certas partes do corpo comeam a operar de forma autnoma e no coordenada com o resto do organismo. Sempre que o(a) Infectado(a) obtiver AA em um teste, um deles se transfor marm , representando um espasmo, bloqueio ou conito interno. Aberrao O corpo do(a) Infectado(a)se torna completamente irreconhecvel, mudando completamente a apa rncia e a voz do(a) Infectado(a)ara um aspecto de aberro retorcida e mal formada, podendo afetar atesmo o nmero de membros, à escolha do\\(a Assimilador\\(a. Assimilao Hipersensvel 10 O mundspero e invasivo, especialmente ao(a) Infectado(a)\\ue sofre de hipersensibilidade; dor ou rudos intensos podem ser particularmente agressivos. Vulnerabilidade a Dor O sistema nervoso do(a) Infectado(a)orna excesivamente responsivo a estmulos externos. Sempre que sofrer dano fsico, mesmo que mnimo, o(a) Infectado(a)sofre tamm uma penalidade de no prximo teste que incluir Potncia Reao ou Resoluo Vulnerabilidade Emocional A sensibilidade se expande para o campo emocional. Sempre que o(a) Infectado(a)eceber uma crtica, provoco ou escrnio \\(mesmo que narrativamen te leve, sofre uma penalidade de em todos os testes pelo restante da cena. 150 H - C - CC - A CCC - d . CCCC - s e d , CCCCC -"
      },
      {
        "id": "paus_k_20",
        "nome": "CCCCCC - H C A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": ", . CC - B Dor Degradante O limiar de dor do(a) Infectado(a)se reduz drasti camen te. Toda vez que sofrer dano fsico por ataque corpo a corpo ou queda, perde um Sensibilidade Radical Estmulos ambientais se tornam insuportveis. Em cenas com barulho intenso, temperatura extrema ou ilumino incmoda, o(a) Infectado(a)ofre uma penalidade de AA em todos os testes com Conhecimentos ou Expreo Recuperao Sensvel A hipersensibilidade nervosa impede o descanso re parador. Recupers perdem 50% de ecia ca so o repouso no acontea em ambiente controlado rudos reduzidos, luz baixa e temperatura amena. Essa limito se acumula com outras penalidades de Recupero. Sensibilidade Extrema O sistema nervoso entra em colapso ao ser exposto mltiplos estmulos simultneos. Sempre que houver trs ou mais fontes de estmulo \\(danos, rudos, cheiros, calor..., o(a) Infectado(a)rde imediatamente um e um e no pode manter mais do que um dado em qualquer teste feito até o m da cena. Assimilao Mioclnica J Espasmos e tiques rompem o controle; movimentos errticos minam a sutileza e inviabilizam a preciso do\\(a Infectado\\(a. Espasmos Involuntrios O corpo do(a) Infectado(a)esponde com movimen tos bruscos a estmulos banais. Sempre que oa\\o gadora obtiver qualquer em uma rolagem, oa\\ Assimiladora\\e narrar um pequeno espasmo ou reo involuntria, como um susto, chute leve ou se virar bruscamente. Aflio Grave Os impulsos se intensicam em situs de ten so. Sempre que o(a) Infectado(a)estiver em uma Cena de Conito, sofre uma penalidade de em qualquer. Ao que requeira controle corporal ncluindo recarga de armas, furtividade ou evitar armadilhas. Movimentos Involuntrios A Assimilo gera impulsos sem relo com o am biente. Ao entrar em uma nova cena, oa\\ Assimiladora\\eve escolher aleatoriamente um dos membros do corpo bro, perna, pescoo etc., que serafetado por movimentos involun trios. Durante essa cena, o(a) Infectado(a)ofre penalidade de em qualquer o que dependa daquele membro. Barulhos Involuntrios O corpo passa a responder a no-estmulos. Em qualquer situo de calma ou silncio absoluto, o(a) Infectado(a)compelido a emitir sons invo luntrios \\(como estalar a lngua, ranger os dentes, bater os dedos ou emitir rudos com a garganta, o que anula automaticamente qualquer tentativa de surpresa, camuagem ou emboscada. Agitao Constante A Assimilo interfere na rotina motora. Infectadoa\\o consegue permanecer imvel por mais de um minuto, mesmo que queira. Sempre que for necessrio repousar ou aguardar em posio, ele perde um por minuto. Debilidade Extrema A compulso se torna de bilitante. Em qualquer teste fsico, oa\\ Infectadoa\\ sofre penalidade de , alm de adicional. Alm disso, deve descartar imediatamente a face de dado com maior nmero de as cada rolagem. 151 CCC - d . CCCC . CCCCC - - CCCCCC a s d H C - -"
      },
      {
        "id": "paus_k_21",
        "nome": "CC - A CCC - C CCCC -",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "CCCCC O\\( d CCCCCC A"
      },
      {
        "id": "paus_k_22",
        "nome": "A Assimilao Dissica Q A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "fala se rompe em falhas e sons truncados; pensamento rpido, mas voz irregular, dis tante da comunico habitual. Desvio de Fala Oa fectadoa\\assa a sofrer lapsos de linguagem em momentos de tenso. Sempre que rolar qualquer em uma aço que envolva comunico verbal, o(a) Assimilador(a)e narrar um erro de fala - troca de palavras, gagueira ou silncio repentino ue compro mete a aço ou exige retrato. Fala Debilitada A Assimilo desorganiza o acesso à lingua gem em situs sociais. Sempre que oa  fectadoa\\ealizar testes que incluam Expres o ou Inuncia em dlogo com personagens doa\\ssimiladora, sofre uma penalidade de se tentar formular frases complexas ou expor argumentos longos. Memria Debilitada O distrbio afeta a memria verbal. Oa fecta do\\(a no consegue repetir corretamente instrus ou relatos com mais de uma frase. Sempre que tentar transmitir informo recebida ou repassar mensa gens, o contedo é truncado, invertido ou alterado. Oa\\ssimiladora\\ecide como a informo chega ao destino. Fala Simplificada A Assimilo afeta a articulao vocal. Oa  fectadoa\\o consegue pronunciar corretamente palavras que envolvam nomes prprios, nmeros ou conceitos tcnicos. Em testes envolvendo Engenharia Medicina ou qualquer Conhecimen to, sofre penalidade de AA se a comunico verbal estiver envolvida. Letra Ilegvel O distrbio se alastra para a linguagem escrita. Toda vez que o(a) Infectado(a) tentar se comunicar por escrito, smbolos se confundem, letras se embaralham, e a mensagem no é compreendida - exceto se for entregue pessoalmente junto a um teste de Inu ncia ou Expreo com, no mnimo, AA Fala Incompreensvel O colapso da linguagem é com pleto. Oa fectadoa\\rde a capacidade de produzir fala compre ensvel durante as cenas de Conito ou mesmo em situo de narrativuida que envolvam grande tenso. Se limita a emitir sons desconexos, slabas soltas ou palavras trocadas. Todas as açs que de pendam de comunico verbal devem ser substitudas por mmica, desenhos ou sofrer penalidade de adicionais. A fala normal retorna apenas fora de cena ou com ajuda externa, como outroa  fectadoa\\e intrprete atravs de um teste bem-sucedido de Inuncia Assimilao Terminal K A vitalidade se esgota lentamente; capaci dades desaparecem enquanto a Assimilo toma o corpo do(a) Infectado(a)r completo. Presso Estendida O corpo do(a) Infectado(a)comea a exibir fa lhas de funcionamento. Sempre que sofrer uma penalidade por , essa penalidade persiste por uma cena adicional, mesmo que a causa original tenha desaparecido. Recuperao Sofrida A recupero do organismo se torna inecaz. Sem pre que Regenerar qualquer quantidade de Sade, o(a) Infectado(a)ofre 1 ponto de dano direto antes da Recupero. 152 H -"
      },
      {
        "id": "paus_k_23",
        "nome": "C - - CC - - - A CCC - -",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "CCCC - , - CCCCC - . CCCCCC - - - CC - . H - C -"
      },
      {
        "id": "paus_k_24",
        "nome": "CC - Presso por Fracasso A",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "Assimilo desregula respostas motoras e cogni tivas. Sempre que o(a) Infectado(a)falhar em um teste \\(no mantiver qualquer , sofre penalidade de no prximo teste - acumula se persistir falhando. Aptids Arruinadas Aptids comeam a se desintegrar. No incio de cada cena, o(a) Assimilador(a)scolhe aleatoria mente uma Aptido do(a) Infectado(a)Instinto, Conhecimento ou Prtica. Todas as rolagens envolvendo essa Aptido so tratadas como se no tivesse nenhum nvel atnal da cena. Determinao Hesitante O corpo perde consistncia nas respostas. Sempre que o(a) Infectado(a)sar um para manter dados adicionais, ele deve descartar automa ticamente ou do resultado, escolhido peloa\\ssimiladora. Inaptido Extrema O colapso corporal é inevitvel. Todos os testes do a fectadoa\\ofrem penalidade de e ele perde permanentemente um ponto de uma Aptido base \\(scolha doa\\ssimiladora. Esta perda permanece atue esta muto seja anulada. Uma Aptido pode ser reduzida a 0 desta forma, impossibilitando qualquer teste associado a ela. 153 CCC A"
      },
      {
        "id": "paus_k_25",
        "nome": "CCCC - CCCCC d - A B",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "CCCCCC CC parecem carregar o prprio esprito do ambiente onde surgiram. As ASSIMILAES SINGULARES surgem quando o organismo do(a) Infectado(a) parasita respondem não apenas à sobrevivncia, mas ao chamado silencioso do local que daquele territrio. Seja inspirada pelo predador alfa que ronda a região ou pela resilincia marcada pela histria natural do lugar. No sistema de jogo, as cartas de Paus representam essas raridades. mento que irpresentar uma Assimilaão Singular para os jogadores, abrindo novas possibilidades para que eles escolham ao passar por esse processo de muta. Assimilao do Bosque A Tecidos lenhosos e razes internas permitem ao\\ Infectadoa\\egenerar-se em meio a árvores, mas longe de vegeto seu corpo denha, exigindo contato com solo frtil."
      },
      {
        "id": "paus_k_26",
        "nome": "Embaba A cada hora imvel",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "com os pés ou mos em contato direto com vegeto viva ou solmido, entra em estado de simbiose e Regenera um . Dobra todo dano sofrido nesse perodo. Sofrer dano interrompe o efeito."
      },
      {
        "id": "paus_k_27",
        "nome": "Eucalyptus Se for reduzido",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "aos 1 ou 2, o(a) Infectado(a) pode optar por permanecer imvel por 6 horas em contato com solo frtil para habilitar sua Recupera o como se estivesse no 3. Se for interrompido durante o processo, qualquer teste de Medicina ra viabilizar a Recupero receber adicional no resultado. Araucria Se passar mais de 24 horas sem contato direto com vegeto viva ou solo frtil, o(a) Infectado(a)ofre uma penalidade de em todo teste que inclua Sobrevivncia atestabelecer esse contato por pelo menos 1 hora. Assimilao da Campina 2 O corpo do(a) Infectado(a)dapta ao campo aberto: postura baixa, movimentogeis e per cepo aguada pelo vento e vibrs do solo, garantindo vigilncia constante ereas planas."
      },
      {
        "id": "paus_k_28",
        "nome": "Alecrim Durante o",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "dia, enquanto estiver exposto à luz solar direta por pelo menos 1 hora, pode gastar um para dispensar a necessidade de alimento gua por 24 horas. Esse efeito no se acumula e é anulado por ambientes sem luz natural \\(interiores, subsolo ou neblina densa."
      },
      {
        "id": "paus_k_29",
        "nome": "Cado A epiderme",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "do(a) Infectado(a)orna parcial mente transparente para otimizar a absoro solar. Enquanto exposto ao sol, Recupera um por cena automaticamente. Contudo, sofre um de ataques baseados em calor ou luz intensa \\(como fogo, laser ou clars bioluminescentes. Maria-da-campina A pele fotossinttica do(a) Infectado(a)o tolera bem a auncia de luz natural. A cada dia passado sem exposio direta ao sol \\(ou fonte equivalente, sofre uma penalidade de em testes de Reso luo atue a exposio seja restabelecida por ao menos 1 hora. 154 ASSIMILAÇÕES SINGULARES I - I s S - S pa -"
      },
      {
        "id": "paus_k_30",
        "nome": "BC A I - d - s",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "1"
      },
      {
        "id": "paus_k_31",
        "nome": "A -",
        "custo": "BC",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "155 156 Assimilao do Cerrado 3 Casca grossa protege o(a) Infectado(a)ontra less e aridez; o organismo armazengua em reservas internas e consegue se recuperar as longos pero dos de calor intenso e seca."
      },
      {
        "id": "paus_k_32",
        "nome": "Tatu-canastra Enquanto",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "estiver sob sol forte ou clima seco, voc recebe um ponto de dano a menos de ataques fsi cos. Esse bônus se perde se estiver em climmido, submerso ou sob chuva intensa."
      },
      {
        "id": "paus_k_33",
        "nome": "Mandacaru Sempre que",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "sofrer dois ou mais pontos de dano em um mesmo ataque, a camada externa de sua carapa se fragmenta em estilhos, ferindo quem estiver em alcance corpo a corpo. O atacante so fre um ponto de dano direto, mas vocamm sofre uma penalidade de em testes de Reao até a carapa regenerar \\(o que scorre as m da cena. Lobo-guar Sua anatomia reage mal à umidade. Sempre que entrar em contato prolongado com gua chuva intensa, submerso, clima encharcado, sofre uma penalidade de em testes que incluam Potncia ou Furtividade até se secar completamente. Assimilao da Colina 4 Msculos e tends do(a) Infectado(a)se avolumam para ganhar fora; a resistncia se prolonga em terrenos inclinados e o corpo aprende a economizar energia durante subidangremes."
      },
      {
        "id": "paus_k_34",
        "nome": "Caxinguel Ignora",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "penalidades por terreno inclinado, es correga dio ou irregular durante deslocamentos e escaladas. Sempre que investir em Fuga, adicione . Alm disso, no pode ser derrubado ou desequilibrado por meios fsicos, a menos que o ataque cause dano."
      },
      {
        "id": "paus_k_35",
        "nome": "Porco-do-mato Recebe",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "adicional em testes que incluam Atletismo ao correr, saltar ou escalar, mas sofre a penalidade de adicional em testes que incluam Furtividade devido à rigidez dos movimentos. Jabuti-piranga Em ambientes planos ou excessivamente nivelados ambientes urbanos, corredores, pisos industriais, sofre menos em testes que incluam Reao at deixar o local ou se adaptar por uma cena inteira. Assimilao Desrtica 5 Suor e metabolismo se adaptam à baixa umidade e a temperaturas extremas; o(a) Infectado(a)onsome quantidades reduzidas dgua e desenvolve outras maneiras de se proteger."
      },
      {
        "id": "paus_k_36",
        "nome": "Suculenta Pode permanecer",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "até 5 dias sem consumigua sem sofrer penalidades."
      },
      {
        "id": "paus_k_37",
        "nome": "Diabo-espinhoso O corpo",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "libera secres que irritam olhos e mu cosas. Agressores corpo a corpo sofrem de dano ou adicional em neutralizo da Amea. Toda mantida pelo resto da cena causa de dano a um aliado prximo. Esquilo Terrestre Passa a cavar buracos para dormir em segurana, perde um se no dormir em uma toca. 157 I - - - A"
      },
      {
        "id": "paus_k_38",
        "nome": "A I - A A A C BC A I -",
        "custo": "BC",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "1 A C 1 BC d Assimilao Florestal 6 O corpo do(a) Infectado(a)primora seu equil brio e sua capacidade de se esgueirar em terrenos densos; viso e audio se adaptam à penumbra e a movimento entrrvores é quase imperceptvel aos predadores."
      },
      {
        "id": "paus_k_39",
        "nome": "Morcego-narigudo Passa a",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "ignorar penalidades por baixa luminosidade natural, incluindo crepsculo, sombra densa ou pe numbra. Esse efeito no se aplica à escurido total nem à auncia de luz articial."
      },
      {
        "id": "paus_k_40",
        "nome": "Sucuri Os sons so",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "absorvidos pela pele. Recebe adicio nal em testes que incluem Furtividade ao se mover em vegeto densa, mas sofre em testes que incluem Expreo , pois a vocalizo doa\\ Infectadoa\\orna abafada e pouco audvel. Rato-do-mato Ao sair abruptamente de ambiente sombreado para um muito iluminado, sofre uma penalidade de em testes que incluem Percep por 1 cena, devido aturo do nervptico. Assimilao do Manguezal 7 Poroltram sal e membros se adaptam ao lodo; o(a) Infectado(a)respira e se move em reas encharcadas, resistindo a infecs tpicas de ambientes lamacentos."
      },
      {
        "id": "paus_k_41",
        "nome": "Mangue-vermelho Pode",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "consumigua salobra ou salina sem qualquer prejuzo."
      },
      {
        "id": "paus_k_42",
        "nome": "Caramujo-do-mangue",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "Consegue respirar parcialmente pela pele em am bientes alagadios, permanecendo submerso por at 10 minutos. No entanto, a pele do(a) Infectado(a) torna-se vulnervel, sofrendo um ponto de dano adicional contra ataques fsicos. Sururu Ao passar mais de 6 horas em ambientes secos ambiente urbano, cerrado, alta montanha, a pele comea a rachar. Sofre uma penalidade de em testes que incluam Reao até ser reidratado por imerso ou umidade ambiental. Assimilao Marinha 8 Pulms e msculos se adaptam à presso e corren tes marinhas; o(a) Infectado(a)ada com ecincia e tolera longas imerss, explorando o oceano sem risco de colapso."
      },
      {
        "id": "paus_k_43",
        "nome": "Toninha Você se move duas",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "vezes mais rpido ngua do que um humano comum, e no precisa testar Atletismo para nadar, exceto em tempestades ou redemoinhos. Dobre todos os investidos em Fuga nadando."
      },
      {
        "id": "paus_k_44",
        "nome": "Bigu Tem adicional em",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "testes que incluem Atletismo ngua ou areia fofa, e adiciona em testes que incluem Manufaturas , pois a motricidadna dos dedos foi comprometida. Tartaruga-aruan Sempre que estiver correndo ou saltando em pisos ridos \\(metal, concreto, pedra, sofre em testes que incluem Potncia , devido ao formato instvel das extremidades. 158 I - - B"
      },
      {
        "id": "paus_k_45",
        "nome": "BC A I - BC A I - A A C BC",
        "custo": "C",
        "custoSimbolos": {
          "A": 0,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "C 159 160 Assimilao da Montanha 9 O sangue engrossa e a circulo se ajusta; oa\\ Infectadoa\\suporta ar rarefeito e frio intenso, mantendo energia e estabilidade mesmo em gran des altitudes."
      },
      {
        "id": "paus_k_46",
        "nome": "Urubu-Rei No sofre",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "qualquer penalidade por altitudes eleva das ou ar rarefeito, mesmo acima de 3000m. Pode manter esforo fsico moderado por mais tempo sem fadiga."
      },
      {
        "id": "paus_k_47",
        "nome": "Calango-bandeira Pode",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "prender a respiro por at0 minutos mes mo em movimento, mas em climas quentes e secos perde em testes de Inuncia ou Expreo devido rouquido. Tucanu Ao passar mais de 1 hora em ambientes abafados ou com alta umidade, tem a Sagacidade reduzida em um \\(mnimo 0, como se estivesse em constante mal-estar leve. Assimilao do Pntano 10 Pele e pulms toleram gases e microrganismos dgua estagnada; o(a) Infectado(a)etecta mo vimentos sutis no brejo, usando o terreno alagado como proteo natural."
      },
      {
        "id": "paus_k_48",
        "nome": "Guaiamu Ignora penalidades",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "de movimento em terrenos en charcados ou instveis. Pode atravessar até 2 metros de profundidade dgua ou lama sem necessidade de teste."
      },
      {
        "id": "paus_k_49",
        "nome": "Gara-azul Possui adicional",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "em testes que incluem Furtivi dade ao caminhar sobre lama ou folhas alagadas, pois seus passos no fazem barulho. Contudo, sofre adicional em testes que incluam Reao em ambientes fechados, onde o alongamento das pernas prejudica o equilbrio. Sapo-cururu Se for derrubado ou sofrer queda, deve fazer um teste de Potncia ou irofrer um ponto de dano adicional de todos os ataques atm da cena, por instabilidade nas articuls. Assimilao da Caatinga J O organismo do(a) Infectado(a)prende a reduzir funs em longos perodos secos; desperta com chuvas ocasionais e protege-se de predadores com pele espessa e pontiaguda."
      },
      {
        "id": "paus_k_50",
        "nome": "Rola-bosta Reduz em um",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "ponto todo dano cortante ou perfu rante sofrido por fontes naturais \\(espinhos, facas, garras. Esse efeito no se aplica a armas de fogo ou ataques eneticos."
      },
      {
        "id": "paus_k_51",
        "nome": "Asa-branca A pele",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "do(a) Infectado(a)rotege contra insolo exposio solar extrema por at2 cenas, mesmo sem abrigo ogua. Tem Inuncia reduzida em um \\(mnimo 0, devido à aparncia enrijecida e aspecto vtreo. Tei Em ambientes midos ou com pouca circulo de ar, acumula calor corporal, sofrendo uma penalidade de em testes que incluem Reao as 2 horas. 161 I - - B ,"
      },
      {
        "id": "paus_k_52",
        "nome": "I - - A - C BC I - e BC A",
        "custo": "BC",
        "custoSimbolos": {
          "A": 0,
          "B": 1,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "Assimilao Subterrnea Q Viso perde relevncia entre os sentidos; pele e ouvido detectam vibrs e correntes de ar em tneis. Oa fectadoa\\rienta no escuro e resiste a connamento e baixa oxigeno."
      },
      {
        "id": "paus_k_53",
        "nome": "Tatu-canastra Detecta",
        "custo": "BA",
        "custoSimbolos": {
          "A": 1,
          "B": 1,
          "C": 0
        },
        "minAssimilacao": 5,
        "efeito": "movimentos ou presenas num raio de 10 metros se estiver tocando o cho com as mos ou s descalos, mesmo na escurido. No identica outros detalhes, somente a intensidade e a distncia."
      },
      {
        "id": "paus_k_54",
        "nome": "Coruja-buraqueira Recebe",
        "custo": "AC",
        "custoSimbolos": {
          "A": 1,
          "B": 0,
          "C": 1
        },
        "minAssimilacao": 5,
        "efeito": "adicional em testes que incluem Percep o para identicar sons abafados ou ecos subterrneos, mas sofre adicional em testes que incluem Reao relacionados a rudos altos repentinos \\(tiros, exploss, por conta do sistema auditivo hipersensvel. Morcego-de-cauda-livre Ambientes com mltiplos sons sobrepostos mqui nas, motores, grandes multids\\e sobrecarregam. Tem a Sagacidade reduzida em um \\(mnimo 0\\ nesses locais atue se isole. Assimilao da Tundra K"
      }
    ]
  }
];

export function getCardById(id) {
  return MUTACOES_CATALOG.find(c => c.id === id);
}

export function getMutationById(mutationId) {
  for (const card of MUTACOES_CATALOG) {
    const mut = card.habilidades?.find(h => h.id === mutationId);
    if (mut) {
      return { ...mut, cardNome: card.nome, carta: card.carta, categoria: card.categoria, naipe: card.naipe, suitIcon: card.suitIcon };
    }
  }
  return null;
}

export function filterMutacoes({ search = '', categoria = '', minAssimilacao = null, maxCost = null }) {
  const query = search.trim().toLowerCase();
  const results = [];

  for (const card of MUTACOES_CATALOG) {
    if (categoria && card.categoria !== categoria) continue;

    for (const h of card.habilidades || []) {
      if (minAssimilacao !== null && h.minAssimilacao > minAssimilacao) continue;
      
      const matchSearch = !query || 
        card.nome.toLowerCase().includes(query) ||
        card.carta.toLowerCase().includes(query) ||
        h.nome.toLowerCase().includes(query) ||
        h.efeito.toLowerCase().includes(query);

      if (matchSearch) {
        results.push({
          ...h,
          cardId: card.id,
          cardNome: card.nome,
          carta: card.carta,
          categoria: card.categoria,
          naipe: card.naipe,
          suitIcon: card.suitIcon,
          letter: card.letter
        });
      }
    }
  }

  return results;
}
