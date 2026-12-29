'use strict';
/*
 * Verbentrainer: Formen werden aus Regeln erzeugt, Ausnahmen stehen ausdrücklich in der Liste.
 * Gestaffelt nach Lernjahr (Primo, Secondo, Terzo anno): jede Zeit und jedes Verb hat einen Band, ab dem es geübt wird (kumulativ).
 *   Band 1: Presente, Passato prossimo · Band 2: Imperfetto, Futuro, Condizionale, Imperativo, stare + Gerundio,
 *   Trapassato prossimo, Congiuntivo presente (laut Verbtabelle im Anhang von Band 2) · Band 3: Congiuntivo
 *   passato/imperfetto/trapassato, Condizionale passato.
 * Übungen: Tabelle, Blitzrunde, Im Satz (tippen), Welche Form? (antippen), Hilfsverb und Partizip.
 */
const VB_PERSONS = ['io', 'tu', 'lui / lei', 'noi', 'voi', 'loro'];
const VB_IMP_PERSONS = ['tu', 'Lei', 'noi', 'voi'];
/* [Schlüssel, Name, ab Band] */
const VB_TENSES = [
  ['pres', 'Presente', 1],
  ['pp', 'Passato prossimo', 1],
  ['impf', 'Imperfetto', 2],
  ['fut', 'Futuro', 2],
  ['cond', 'Condizionale', 2],
  ['imp', 'Imperativo', 2],
  ['ger', 'stare + Gerundio', 2],
  ['trap', 'Trapassato prossimo', 2],
  ['cong', 'Congiuntivo presente', 2],
  ['congp', 'Congiuntivo passato', 3],
  ['congi', 'Congiuntivo imperfetto', 3],
  ['congt', 'Congiuntivo trapassato', 3],
  ['condp', 'Condizionale passato', 3]
];
const VB_BANDS = [[1, '1. Lernjahr'], [2, '2. Lernjahr'], [3, '3. Lernjahr']];
const vbPersons = t => (t === 'imp' ? VB_IMP_PERSONS : VB_PERSONS);
const VB_GROUPS = [
  ['reg', 'Regelmäßig'],
  ['aux', 'Hilfs- und Modalverben'],
  ['irr', 'Unregelmäßig'],
  ['refl', 'Reflexiv'],
  ['all', 'Alle']
];
/* [Infinitiv, Deutsch, Gruppe, Klasse, Besonderheiten, ab Band (Standard 1)] – Klasse: are | ere | ire | isc
   Besonderheiten: aux, pp, pres, impf (Stamm oder Formen), fut (Stamm), cong/congi/imp (Formen), ger, noImp, noGer
   Nebenformen als Liste: pp ['perso', 'perduto'], fut ['seder', 'sieder'], pres [['devo', 'debbo'], …];
   auxAlt: zweites zulässiges Hilfsverb (vivere: ha vissuto / è vissuto) */
const VB_DATA = [
  ['parlare', 'sprechen', 'reg', 'are', {}],
  ['abitare', 'wohnen', 'reg', 'are', {}],
  ['lavorare', 'arbeiten', 'reg', 'are', {}],
  ['comprare', 'kaufen', 'reg', 'are', {}],
  ['guardare', 'ansehen', 'reg', 'are', {}],
  ['ascoltare', 'zuhören', 'reg', 'are', {}],
  ['studiare', 'lernen, studieren', 'reg', 'are', { fut: 'studier' }],
  ['mangiare', 'essen', 'reg', 'are', {}],
  ['cominciare', 'beginnen', 'reg', 'are', {}],
  ['cercare', 'suchen', 'reg', 'are', {}],
  ['giocare', 'spielen', 'reg', 'are', {}],
  ['pagare', 'bezahlen', 'reg', 'are', {}],
  ['arrivare', 'ankommen', 'reg', 'are', { aux: 'essere' }],
  ['tornare', 'zurückkehren', 'reg', 'are', { aux: 'essere' }],
  ['vendere', 'verkaufen', 'reg', 'ere', {}],
  ['prendere', 'nehmen', 'reg', 'ere', { pp: 'preso' }],
  ['scrivere', 'schreiben', 'reg', 'ere', { pp: 'scritto' }],
  ['leggere', 'lesen', 'reg', 'ere', { pp: 'letto' }],
  ['chiedere', 'fragen', 'reg', 'ere', { pp: 'chiesto' }],
  ['mettere', 'stellen, legen', 'reg', 'ere', { pp: 'messo' }],
  ['rispondere', 'antworten', 'reg', 'ere', { pp: 'risposto' }],
  ['vedere', 'sehen', 'reg', 'ere', { pp: 'visto', fut: 'vedr' }],
  ['vivere', 'leben', 'reg', 'ere', { pp: 'vissuto', fut: 'vivr', auxAlt: 'essere' }],
  ['conoscere', 'kennen', 'reg', 'ere', { pp: 'conosciuto', pres: ['conosco', 'conosci', 'conosce', 'conosciamo', 'conoscete', 'conoscono'] }],
  ['sentire', 'hören, fühlen', 'reg', 'ire', {}],
  ['dormire', 'schlafen', 'reg', 'ire', {}],
  ['partire', 'abfahren', 'reg', 'ire', { aux: 'essere' }],
  ['aprire', 'öffnen', 'reg', 'ire', { pp: 'aperto' }],
  ['offrire', 'anbieten', 'reg', 'ire', { pp: 'offerto' }],
  ['capire', 'verstehen', 'reg', 'isc', {}],
  ['finire', 'beenden', 'reg', 'isc', {}],
  ['preferire', 'vorziehen', 'reg', 'isc', {}],
  ['pulire', 'putzen', 'reg', 'isc', {}],
  ['essere', 'sein', 'aux', 'ere', {
    aux: 'essere', pp: 'stato', pres: ['sono', 'sei', 'è', 'siamo', 'siete', 'sono'],
    impf: ['ero', 'eri', 'era', 'eravamo', 'eravate', 'erano'], fut: 'sar', ger: 'essendo',
    cong: ['sia', 'sia', 'sia', 'siamo', 'siate', 'siano'], congi: ['fossi', 'fossi', 'fosse', 'fossimo', 'foste', 'fossero'],
    imp: [['sii'], ['sia'], ['siamo'], ['siate']], noGer: true
  }],
  ['avere', 'haben', 'aux', 'ere', {
    pp: 'avuto', pres: ['ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno'], fut: 'avr',
    cong: ['abbia', 'abbia', 'abbia', 'abbiamo', 'abbiate', 'abbiano'], imp: [['abbi'], ['abbia'], ['abbiamo'], ['abbiate']], noGer: true
  }],
  ['potere', 'können', 'aux', 'ere', {
    pp: 'potuto', pres: ['posso', 'puoi', 'può', 'possiamo', 'potete', 'possono'], fut: 'potr', noImp: true, noGer: true
  }],
  ['volere', 'wollen', 'aux', 'ere', {
    pp: 'voluto', pres: ['voglio', 'vuoi', 'vuole', 'vogliamo', 'volete', 'vogliono'], fut: 'vorr', noImp: true, noGer: true
  }],
  ['dovere', 'müssen', 'aux', 'ere', {
    pp: 'dovuto', pres: [['devo', 'debbo'], 'devi', 'deve', 'dobbiamo', 'dovete', ['devono', 'debbono']], fut: 'dovr', noImp: true, noGer: true,
    cong: [['debba', 'deva'], ['debba', 'deva'], ['debba', 'deva'], 'dobbiamo', 'dobbiate', ['debbano', 'devano']]
  }],
  ['sapere', 'wissen, können', 'aux', 'ere', {
    pp: 'saputo', pres: ['so', 'sai', 'sa', 'sappiamo', 'sapete', 'sanno'], fut: 'sapr', noGer: true,
    cong: ['sappia', 'sappia', 'sappia', 'sappiamo', 'sappiate', 'sappiano'], imp: [['sappi'], ['sappia'], ['sappiamo'], ['sappiate']]
  }],
  ['andare', 'gehen, fahren', 'irr', 'are', {
    aux: 'essere', pres: ['vado', 'vai', 'va', 'andiamo', 'andate', 'vanno'], fut: 'andr',
    imp: [["va'", 'vai'], ['vada'], ['andiamo'], ['andate']]
  }],
  ['venire', 'kommen', 'irr', 'ire', {
    aux: 'essere', pp: 'venuto', pres: ['vengo', 'vieni', 'viene', 'veniamo', 'venite', 'vengono'], fut: 'verr'
  }],
  ['fare', 'machen, tun', 'irr', 'are', {
    pp: 'fatto', pres: ['faccio', 'fai', 'fa', 'facciamo', 'fate', 'fanno'], impf: 'facev', fut: 'far',
    imp: [["fa'", 'fai'], ['faccia'], ['facciamo'], ['fate']]
  }],
  ['dare', 'geben', 'irr', 'are', {
    pp: 'dato', pres: ['do', 'dai', 'dà', 'diamo', 'date', 'danno'], fut: 'dar',
    cong: ['dia', 'dia', 'dia', 'diamo', 'diate', 'diano'], congi: ['dessi', 'dessi', 'desse', 'dessimo', 'deste', 'dessero'],
    imp: [["da'", 'dai'], ['dia'], ['diamo'], ['date']]
  }],
  ['stare', 'sein, bleiben, sich befinden', 'irr', 'are', {
    aux: 'essere', pres: ['sto', 'stai', 'sta', 'stiamo', 'state', 'stanno'], fut: 'star', noGer: true,
    cong: ['stia', 'stia', 'stia', 'stiamo', 'stiate', 'stiano'], congi: ['stessi', 'stessi', 'stesse', 'stessimo', 'steste', 'stessero'],
    imp: [["sta'", 'stai'], ['stia'], ['stiamo'], ['state']]
  }],
  ['dire', 'sagen', 'irr', 'ire', {
    pp: 'detto', pres: ['dico', 'dici', 'dice', 'diciamo', 'dite', 'dicono'], impf: 'dicev', fut: 'dir',
    imp: [["di'"], ['dica'], ['diciamo'], ['dite']]
  }],
  ['uscire', 'ausgehen, hinausgehen', 'irr', 'ire', {
    aux: 'essere', pres: ['esco', 'esci', 'esce', 'usciamo', 'uscite', 'escono']
  }],
  ['bere', 'trinken', 'irr', 'ere', {
    pp: 'bevuto', pres: ['bevo', 'bevi', 'beve', 'beviamo', 'bevete', 'bevono'], impf: 'bevev', fut: 'berr'
  }],
  ['scegliere', 'wählen', 'irr', 'ere', {
    pp: 'scelto', pres: ['scelgo', 'scegli', 'sceglie', 'scegliamo', 'scegliete', 'scelgono']
  }],
  ['tenere', 'halten', 'irr', 'ere', {
    pp: 'tenuto', pres: ['tengo', 'tieni', 'tiene', 'teniamo', 'tenete', 'tengono'], fut: 'terr'
  }],
  ['rimanere', 'bleiben', 'irr', 'ere', {
    aux: 'essere', pp: 'rimasto', pres: ['rimango', 'rimani', 'rimane', 'rimaniamo', 'rimanete', 'rimangono'], fut: 'rimarr'
  }],
  ['salire', 'hinaufgehen, einsteigen', 'irr', 'ire', {
    aux: 'essere', pres: ['salgo', 'sali', 'sale', 'saliamo', 'salite', 'salgono']
  }],
  ['piacere', 'gefallen', 'irr', 'ere', {
    aux: 'essere', pp: 'piaciuto', pres: ['piaccio', 'piaci', 'piace', 'piacciamo', 'piacete', 'piacciono']
  }],
  ['togliere', 'entfernen, ausziehen', 'irr', 'ere', {
    pp: 'tolto', pres: ['tolgo', 'togli', 'toglie', 'togliamo', 'togliete', 'tolgono']
  }],
  ['raccogliere', 'sammeln, aufheben', 'irr', 'ere', {
    pp: 'raccolto', pres: ['raccolgo', 'raccogli', 'raccoglie', 'raccogliamo', 'raccogliete', 'raccolgono']
  }],
  ['cadere', 'fallen', 'irr', 'ere', {
    aux: 'essere', pp: 'caduto', fut: 'cadr'
  }],
  ['valere', 'gelten, wert sein', 'irr', 'ere', {
    aux: 'essere', pp: 'valso', pres: ['valgo', 'vali', 'vale', 'valiamo', 'valete', 'valgono'], fut: 'varr'
  }],
  ['porre', 'legen, stellen', 'irr', 'ere', {
    pp: 'posto', pres: ['pongo', 'poni', 'pone', 'poniamo', 'ponete', 'pongono'], impf: 'ponev', fut: 'porr'
  }],
  ['chiamarsi', 'heißen', 'refl', 'are', { noImp: true, noGer: true }],
  ['alzarsi', 'aufstehen', 'refl', 'are', {}],
  ['lavarsi', 'sich waschen', 'refl', 'are', {}],
  ['svegliarsi', 'aufwachen', 'refl', 'are', {}],
  ['vestirsi', 'sich anziehen', 'refl', 'ire', {}],
  ['divertirsi', 'sich amüsieren', 'refl', 'ire', {}],
  ['sentirsi', 'sich fühlen', 'refl', 'ire', {}],
  ['mettersi', 'sich (etw.) anziehen, sich setzen', 'refl', 'ere', { pp: 'messo' }],
  // Primo anno: weitere häufige Verben
  ['aspettare', 'warten', 'reg', 'are', {}],
  ['ballare', 'tanzen', 'reg', 'are', {}],
  ['cantare', 'singen', 'reg', 'are', {}],
  ['cucinare', 'kochen', 'reg', 'are', {}],
  ['entrare', 'eintreten', 'reg', 'are', { aux: 'essere' }],
  ['imparare', 'lernen', 'reg', 'are', {}],
  ['incontrare', 'treffen', 'reg', 'are', {}],
  ['invitare', 'einladen', 'reg', 'are', {}],
  ['nuotare', 'schwimmen', 'reg', 'are', {}],
  ['portare', 'bringen, tragen', 'reg', 'are', {}],
  ['preparare', 'vorbereiten', 'reg', 'are', {}],
  ['provare', 'probieren, anprobieren', 'reg', 'are', {}],
  ['restare', 'bleiben', 'reg', 'are', { aux: 'essere' }],
  ['suonare', 'spielen (Instrument), klingeln', 'reg', 'are', {}],
  ['telefonare', 'telefonieren', 'reg', 'are', {}],
  ['trovare', 'finden', 'reg', 'are', {}],
  ['viaggiare', 'reisen', 'reg', 'are', {}],
  ['visitare', 'besichtigen, besuchen', 'reg', 'are', {}],
  ['chiamare', 'rufen, anrufen', 'reg', 'are', {}],
  ['pensare', 'denken', 'reg', 'are', {}],
  ['lasciare', 'lassen, verlassen', 'reg', 'are', {}],
  ['spiegare', 'erklären', 'reg', 'are', {}],
  ['mandare', 'schicken', 'reg', 'are', {}],
  ['disegnare', 'zeichnen', 'reg', 'are', {}],
  ['ricordare', 'sich erinnern an', 'reg', 'are', {}],
  ['chiudere', 'schließen', 'reg', 'ere', { pp: 'chiuso' }],
  ['credere', 'glauben', 'reg', 'ere', {}],
  ['perdere', 'verlieren', 'reg', 'ere', { pp: ['perso', 'perduto'] }],
  ['ricevere', 'erhalten', 'reg', 'ere', {}],
  ['ripetere', 'wiederholen', 'reg', 'ere', {}],
  ['spendere', 'ausgeben (Geld)', 'reg', 'ere', { pp: 'speso' }],
  ['correre', 'laufen, rennen', 'reg', 'ere', { pp: 'corso' }],
  ['decidere', 'entscheiden', 'reg', 'ere', { pp: 'deciso' }],
  ['scendere', 'hinuntergehen, aussteigen', 'reg', 'ere', { pp: 'sceso', aux: 'essere' }],
  ['seguire', 'folgen', 'reg', 'ire', {}],
  ['servire', 'servieren, bedienen', 'reg', 'ire', {}],
  ['spedire', 'schicken (Post)', 'reg', 'isc', {}],
  ['costruire', 'bauen', 'reg', 'isc', {}],
  ['prepararsi', 'sich vorbereiten', 'refl', 'are', {}],
  ['riposarsi', 'sich ausruhen', 'refl', 'are', {}],
  ['fermarsi', 'anhalten, stehen bleiben', 'refl', 'are', {}],
  ['addormentarsi', 'einschlafen', 'refl', 'are', {}],
  ['annoiarsi', 'sich langweilen', 'refl', 'are', {}],
  // Secondo anno
  ['vincere', 'gewinnen', 'reg', 'ere', { pp: 'vinto' }, 2],
  ['accendere', 'anzünden, einschalten', 'reg', 'ere', { pp: 'acceso' }, 2],
  ['piangere', 'weinen', 'reg', 'ere', { pp: 'pianto' }, 2],
  ['ridere', 'lachen', 'reg', 'ere', { pp: 'riso' }, 2],
  ['sorridere', 'lächeln', 'reg', 'ere', { pp: 'sorriso' }, 2],
  ['smettere', 'aufhören', 'reg', 'ere', { pp: 'smesso' }, 2],
  ['promettere', 'versprechen', 'reg', 'ere', { pp: 'promesso' }, 2],
  ['permettere', 'erlauben', 'reg', 'ere', { pp: 'permesso' }, 2],
  ['descrivere', 'beschreiben', 'reg', 'ere', { pp: 'descritto' }, 2],
  ['correggere', 'korrigieren', 'reg', 'ere', { pp: 'corretto' }, 2],
  ['discutere', 'diskutieren', 'reg', 'ere', { pp: 'discusso' }, 2],
  ['nascere', 'geboren werden', 'reg', 'ere', { pp: 'nato', aux: 'essere', noImp: true }, 2],
  ['soffrire', 'leiden', 'reg', 'ire', { pp: 'sofferto' }, 2],
  ['scoprire', 'entdecken', 'reg', 'ire', { pp: 'scoperto' }, 2],
  ['suggerire', 'vorschlagen', 'reg', 'isc', {}, 2],
  ['sparire', 'verschwinden', 'reg', 'isc', { aux: 'essere' }, 2],
  ['spegnere', 'ausmachen, ausschalten', 'irr', 'ere', {
    pp: 'spento', pres: ['spengo', 'spegni', 'spegne', 'spegniamo', 'spegnete', 'spengono']
  }, 2],
  ['tradurre', 'übersetzen', 'irr', 'ere', {
    pp: 'tradotto', pres: ['traduco', 'traduci', 'traduce', 'traduciamo', 'traducete', 'traducono'], impf: 'traducev', fut: 'tradurr'
  }, 2],
  ['sedersi', 'sich setzen', 'refl', 'ere', {
    pres: ['siedo', 'siedi', 'siede', 'sediamo', 'sedete', 'siedono'], fut: ['seder', 'sieder']
  }, 2],
  ['innamorarsi', 'sich verlieben', 'refl', 'are', {}, 2],
  ['arrabbiarsi', 'sich ärgern', 'refl', 'are', {}, 2],
  ['iscriversi', 'sich anmelden', 'refl', 'ere', { pp: 'iscritto' }, 2],
  ['trasferirsi', 'umziehen', 'refl', 'isc', {}, 2],
  // Terzo anno
  ['accettare', 'annehmen', 'reg', 'are', {}, 3],
  ['apprezzare', 'schätzen', 'reg', 'are', {}, 3],
  ['realizzare', 'verwirklichen', 'reg', 'are', {}, 3],
  ['impiegare', 'verwenden, brauchen', 'reg', 'are', {}, 3],
  ['ricercare', 'suchen, nachsehen', 'reg', 'are', {}, 3],
  ['praticare', 'ausüben, treiben', 'reg', 'are', {}, 3],
  ['temere', 'fürchten', 'reg', 'ere', {}, 3],
  ['sbattere', 'stoßen, knallen', 'reg', 'ere', {}, 3],
  ['difendere', 'verteidigen', 'reg', 'ere', { pp: 'difeso' }, 3],
  ['proteggere', 'schützen', 'reg', 'ere', { pp: 'protetto' }, 3],
  ['reggere', 'standhalten', 'reg', 'ere', { pp: 'retto' }, 3],
  ['risolvere', 'lösen', 'reg', 'ere', { pp: 'risolto' }, 3],
  ['travolgere', 'überrollen', 'reg', 'ere', { pp: 'travolto' }, 3],
  ['accrescere', 'vergrößern', 'reg', 'ere', { pp: 'accresciuto' }, 3],
  ['esplodere', 'explodieren', 'reg', 'ere', { pp: 'esploso', aux: 'essere' }, 3],
  ['sopravvivere', 'überleben', 'reg', 'ere', { pp: 'sopravvissuto', aux: 'essere', fut: 'sopravvivr' }, 3],
  ['abolire', 'abschaffen', 'reg', 'isc', {}, 3],
  ['distribuire', 'verteilen', 'reg', 'isc', {}, 3],
  ['cogliere', 'ergreifen, pflücken', 'irr', 'ere', {
    pp: 'colto', pres: ['colgo', 'cogli', 'coglie', 'cogliamo', 'cogliete', 'colgono']
  }, 3],
  ['proporre', 'vorschlagen', 'irr', 'ere', {
    pp: 'proposto', pres: ['propongo', 'proponi', 'propone', 'proponiamo', 'proponete', 'propongono'], impf: 'proponev', fut: 'proporr'
  }, 3],
  ['produrre', 'herstellen', 'irr', 'ere', {
    pp: 'prodotto', pres: ['produco', 'produci', 'produce', 'produciamo', 'producete', 'producono'], impf: 'producev', fut: 'produrr'
  }, 3],
  ['sostenere', 'unterstützen', 'irr', 'ere', {
    pp: 'sostenuto', pres: ['sostengo', 'sostieni', 'sostiene', 'sosteniamo', 'sostenete', 'sostengono'], fut: 'sosterr'
  }, 3],
  ['appartenere', 'gehören', 'irr', 'ere', {
    aux: 'essere', auxAlt: 'avere', pp: 'appartenuto', pres: ['appartengo', 'appartieni', 'appartiene', 'apparteniamo', 'appartenete', 'appartengono'], fut: 'apparterr', noImp: true, noGer: true
  }, 3],
  ['intervenire', 'einschreiten', 'irr', 'ire', {
    aux: 'essere', pp: 'intervenuto', pres: ['intervengo', 'intervieni', 'interviene', 'interveniamo', 'intervenite', 'intervengono'], fut: 'interverr'
  }, 3],
  ['morire', 'sterben', 'irr', 'ire', {
    aux: 'essere', pp: 'morto', pres: ['muoio', 'muori', 'muore', 'moriamo', 'morite', 'muoiono'], noImp: true
  }, 3],
  ['stupirsi', 'sich wundern', 'refl', 'isc', {}, 3],
  ['concentrarsi', 'sich konzentrieren', 'refl', 'are', {}, 3],
  ['abituarsi', 'sich gewöhnen', 'refl', 'are', {}, 3]
];
/* Ab Band 2: weitere unregelmäßige Verben; ohne Imperativ/Gerundio, wo er im Unterricht nicht vorkommt. */
const VB_LATER = { scegliere: 2, tenere: 2, rimanere: 2, salire: 2, piacere: 2, togliere: 2, raccogliere: 2, cadere: 2, valere: 2, porre: 2, offrire: 2, vivere: 1 };
const VB_NO = { piacere: { noImp: true, noGer: true }, valere: { noImp: true, noGer: true }, cadere: { noImp: true } };
const VB_REFL = ['mi', 'ti', 'si', 'ci', 'vi', 'si'];
const VB_ENDINGS = {
  are: ['o', 'i', 'a', 'iamo', 'ate', 'ano'],
  ere: ['o', 'i', 'e', 'iamo', 'ete', 'ono'],
  ire: ['o', 'i', 'e', 'iamo', 'ite', 'ono'],
  isc: ['isco', 'isci', 'isce', 'iamo', 'ite', 'iscono']
};


const VB_AUX = {
  essere: ['sono', 'sei', 'è', 'siamo', 'siete', 'sono'],
  avere: ['ho', 'hai', 'ha', 'abbiamo', 'avete', 'hanno']
};
/* Hilfsverb je zusammengesetzter Zeit */
const VB_AUX_T = {
  pp: VB_AUX,
  trap: { essere: ['ero', 'eri', 'era', 'eravamo', 'eravate', 'erano'], avere: ['avevo', 'avevi', 'aveva', 'avevamo', 'avevate', 'avevano'] },
  congp: { essere: ['sia', 'sia', 'sia', 'siamo', 'siate', 'siano'], avere: ['abbia', 'abbia', 'abbia', 'abbiamo', 'abbiate', 'abbiano'] },
  congt: { essere: ['fossi', 'fossi', 'fosse', 'fossimo', 'foste', 'fossero'], avere: ['avessi', 'avessi', 'avesse', 'avessimo', 'aveste', 'avessero'] },
  condp: { essere: ['sarei', 'saresti', 'sarebbe', 'saremmo', 'sareste', 'sarebbero'], avere: ['avrei', 'avresti', 'avrebbe', 'avremmo', 'avreste', 'avrebbero'] }
};
const VB_STARE = ['sto', 'stai', 'sta', 'stiamo', 'state', 'stanno'];
const vbList6 = x => (Array.isArray(x) ? x : [x]);

/* Verbliste mit fertigen Formen: { inf, de, group, band, aux, pp, tenses: { pres: [[Varianten] × 6], ... } } */
function vbBuild([inf, de, group, cls, o0, band0]) {
  const o = Object.assign({}, o0, VB_NO[inf] || {});
  const band = band0 || VB_LATER[inf] || 1;
  const refl = inf.endsWith('si');
  const base = refl ? inf.slice(0, -2) + 'e' : inf;
  let stem = base.slice(0, -3);
  const ends = VB_ENDINGS[cls];
  const join = (s, e) => (s.endsWith('i') && e.startsWith('i') ? s + e.slice(1) : s + e);
  // -care/-gare: h vor e/i
  const hard = /[cg]$/.test(stem) && cls === 'are';
  // presAll: alle zulässigen Formen je Person (devo / debbo); pres: die Hauptform, aus der andere Zeiten entstehen
  const presAll = (o.pres || ends.map(e => (hard && /^[ie]/.test(e) ? stem + 'h' + e : join(stem, e)))).map(vbList6);
  const pres = presAll.map(x => x[0]);
  const impfStem = typeof o.impf === 'string' ? o.impf : stem + (cls === 'are' ? 'av' : cls === 'ere' ? 'ev' : 'iv');
  const impf = Array.isArray(o.impf) ? o.impf : ['o', 'i', 'a', 'amo', 'ate', 'ano'].map(e => impfStem + e);
  let fs = o.fut;
  if (!fs) {
    // -ciare/-giare verlieren das i (mangerò), sonst bleibt es (studierò, sveglierò)
    if (cls === 'are') fs = (hard ? stem + 'h' : /[cg]i$/.test(stem) ? stem.slice(0, -1) : stem) + 'er';
    else fs = stem + (cls === 'ere' ? 'er' : 'ir');
    if (cls === 'are' && /[cg]$/.test(stem) && !hard) fs = stem + 'er';
  }
  const fut = ['ò', 'ai', 'à', 'emo', 'ete', 'anno'].map(e => vbList6(fs).map(s => s + e));
  const cond = ['ei', 'esti', 'ebbe', 'emmo', 'este', 'ebbero'].map(e => vbList6(fs).map(s => s + e));
  // Congiuntivo presente: aus der 1. Person Präsens (vado → vada) bzw. regelmäßig
  let cong = o.cong;
  if (!cong) {
    let sg;
    if (o.pres) sg = pres[0].replace(/o$/, 'a');
    else if (cls === 'are') sg = hard ? stem + 'hi' : join(stem, 'i');
    else if (cls === 'isc') sg = stem + 'isca';
    else sg = stem + 'a';
    cong = [sg, sg, sg, pres[3], pres[3].replace(/iamo$/, 'iate'), sg + 'no'];
  }
  cong = cong.map(vbList6);
  const congi = (o.congi || ['ssi', 'ssi', 'sse', 'ssimo', 'ste', 'ssero'].map(e => impfStem.replace(/v$/, '') + e)).map(vbList6);
  // Imperativo: tu, Lei, noi, voi
  let imp = null;
  if (!o.noImp) {
    imp = o.imp || [
      [cls === 'are' ? pres[2] : pres[1]],
      cong[2],
      [pres[3]],
      [pres[4]]
    ];
    if (refl) imp = [imp[0].map(f => f + 'ti'), imp[1].map(f => 'si ' + f), imp[2].map(f => f + 'ci'), imp[3].map(f => f + 'vi')];
  }
  // Gerundio mit stare
  const gerF = o.ger || (typeof o.impf === 'string' && /ev$/.test(o.impf) ? o.impf.slice(0, -2) + 'endo' : stem + (cls === 'are' ? 'ando' : 'endo'));
  const auxKey = refl ? 'essere' : o.aux || 'avere';
  const auxAlt = refl ? '' : o.auxAlt || '';
  const pps = vbList6(o.pp || stem + (cls === 'are' ? 'ato' : cls === 'ere' ? 'uto' : 'ito'));
  const pp = pps[0];
  // Mit essere richtet sich das Partizip nach dem Subjekt; fg merkt sich für jede solche Form das Geschlecht.
  const fg = {};
  const withAux = (t, a, i) => {
    const h = VB_AUX_T[t][a][i];
    if (a !== 'essere') return pps.map(p => h + ' ' + p);
    return pps.flatMap(p => {
      const m = p.replace(/o$/, '');
      const pair = i < 3 ? [m + 'o', m + 'a'] : [m + 'i', m + 'e'];
      return pair.map((x, k) => {
        const f = (refl ? VB_REFL[i] + ' ' : '') + h + ' ' + x;
        fg[f] = k ? 'f' : 'm';
        return h + ' ' + x;
      });
    });
  };
  const compound = t => VB_PERSONS.map((_, i) => [auxKey, auxAlt].filter(Boolean).flatMap(a => withAux(t, a, i)));
  const tenses = {
    pres: presAll,
    pp: compound('pp'),
    impf: impf.map(x => [x]),
    fut,
    cond,
    trap: compound('trap'),
    cong,
    congp: compound('congp'),
    congi,
    congt: compound('congt'),
    condp: compound('condp')
  };
  if (!o.noGer) tenses.ger = VB_STARE.map(s => [s + ' ' + gerF]);
  if (refl) {
    Object.keys(tenses).forEach(k => {
      tenses[k] = tenses[k].map((forms, i) => forms.map(f => VB_REFL[i] + ' ' + f));
    });
  }
  if (imp) tenses.imp = imp;
  return { inf, de, group, band, tenses, pp, pps, aux: auxKey, auxAlt, fg };
}
/* Build 13 (UI13-08): Die ≈ 25 ms (4-fach gedrosselt) für alle Formen nicht beim Start, sondern bei der ersten Nutzung
   oder in einer Ruhepause danach. VB_VERBS bleibt dasselbe Feld; Zugriffe gehen über vbAlle(). */
const VB_VERBS = [];
function vbAlle() {
  if (!VB_VERBS.length) VB_VERBS.push(...VB_DATA.map(vbBuild));
  return VB_VERBS;
}
if (typeof window !== 'undefined') addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => vbAlle(), { timeout: 4000 }));
/* Formen passend zum Geschlecht des Subjekts ('m' | 'f'): bei essere bleibt nur das passende Partizip (Giulia è scesa). */
const vbGenderForms = (verb, forms, g) => (g ? forms.filter(f => !verb.fg[f] || verb.fg[f] === g) : forms);
const vbAuxOk = (verb, aux) => aux === verb.aux || (!!verb.auxAlt && aux === verb.auxAlt);

/* Sätze für „Im Satz“ und „Welche Form?“: [Band, Zeit, Verb, Person, Satz mit ___, Geschlecht des Subjekts]. Person bei imp: 0 tu, 1 Lei, 2 noi, 3 voi.
   Geschlecht 'm' oder 'f' nur, wenn der Satz es festlegt (Giulia, Luca, il treno): Dann zählt bei essere-Verben und Reflexiven allein
   das passende Partizip. Ohne Angabe (io, tu, noi, voi …) sind beide Formen richtig. */
const VB_SENT = [
  [1, 'pres', 'aspettare', 0, '(Io) ___ l’autobus davanti alla scuola.'],
  [1, 'pres', 'cucinare', 2, 'La domenica il nonno ___ le lasagne.'],
  [1, 'pres', 'suonare', 1, '(Tu) ___ la chitarra?'],
  [1, 'pres', 'chiudere', 4, 'Ragazzi, ___ la finestra, per favore?'],
  [1, 'pres', 'spedire', 3, '(Noi) ___ una cartolina ai nonni.'],
  [1, 'pres', 'annoiarsi', 5, 'Durante le vacanze i miei fratelli ___ un po’.'],
  [1, 'pp', 'perdere', 0, 'Ieri (io) ___ le chiavi di casa.'],
  [1, 'pp', 'scendere', 2, 'Giulia ___ dall’autobus in piazza.', 'f'],
  [1, 'pp', 'incontrare', 3, 'Sabato (noi) ___ Marco al cinema.'],
  [1, 'pp', 'decidere', 5, 'I ragazzi ___ di andare al mare.'],
  [1, 'pp', 'addormentarsi', 1, 'A che ora ___ ieri sera, Luca?', 'm'],
  [2, 'impf', 'nuotare', 3, 'Da bambini (noi) ___ ogni giorno nel lago.'],
  [2, 'fut', 'viaggiare', 0, 'L’anno prossimo (io) ___ in Sicilia.'],
  [2, 'cond', 'spegnere', 1, '___ (tu) la luce, per favore?'],
  [2, 'pp', 'vincere', 5, 'Ieri le ragazze ___ la partita.'],
  [2, 'pres', 'sedersi', 0, 'In classe (io) ___ sempre vicino alla finestra.'],
  [2, 'imp', 'spegnere', 0, '___ il telefono durante la lezione!'],
  [1, 'pres', 'prendere', 0, 'Ogni mattina (io) ___ l’autobus alle sette.'],
  [1, 'pres', 'giocare', 2, 'Marco ___ a calcio il sabato.'],
  [1, 'pres', 'capire', 4, 'Ragazzi, ___ l’esercizio?'],
  [1, 'pres', 'vivere', 5, 'I miei nonni ___ in campagna.'],
  [1, 'pres', 'uscire', 3, 'Stasera (noi) ___ con gli amici.'],
  [1, 'pres', 'venire', 1, '___ (tu) alla festa sabato?'],
  [1, 'pres', 'fare', 4, 'Che cosa ___ (voi) nel tempo libero?'],
  [1, 'pres', 'sapere', 0, 'Non ___ (io) la risposta.'],
  [1, 'pres', 'andare', 2, 'Giulia ___ a scuola in bici.'],
  [1, 'pres', 'cercare', 3, '(Noi) ___ un regalo per Sara.'],
  [1, 'pres', 'dire', 5, 'I miei amici ___ sempre la verità.'],
  [1, 'pres', 'alzarsi', 0, 'La mattina (io) ___ alle sei.'],
  [1, 'pres', 'dovere', 1, '___ (tu) studiare di più.'],
  [1, 'pres', 'bere', 4, '___ (voi) un caffè?'],
  [1, 'pres', 'finire', 0, '(Io) ___ i compiti alle cinque.'],
  [1, 'pres', 'pagare', 1, 'Oggi ___ tu il gelato?'],
  [1, 'pp', 'mangiare', 0, 'Ieri (io) ___ una pizza con Luca.'],
  [1, 'pp', 'andare', 2, 'Sabato scorso Anna ___ al cinema.', 'f'],
  [1, 'pp', 'vedere', 3, '(Noi) ___ un film bellissimo.'],
  [1, 'pp', 'arrivare', 4, 'A che ora ___ (voi) a scuola?'],
  [1, 'pp', 'scrivere', 5, 'I ragazzi ___ una lettera alla nonna.'],
  [1, 'pp', 'leggere', 1, '___ (tu) il libro per domani?'],
  [1, 'pp', 'svegliarsi', 0, 'Stamattina (io) ___ tardi.'],
  [1, 'pp', 'partire', 5, 'I miei genitori ___ per Roma.', 'm'],
  [1, 'pp', 'fare', 1, 'Che cosa ___ (tu) ieri sera?'],
  [1, 'pp', 'tornare', 2, 'Luca ___ a casa a mezzanotte.', 'm'],
  [2, 'impf', 'giocare', 0, 'Da piccolo (io) ___ sempre in giardino.'],
  [2, 'impf', 'dormire', 3, 'In vacanza (noi) ___ fino a tardi.'],
  [2, 'impf', 'studiare', 1, 'Mentre (tu) ___, io cucinavo.'],
  [2, 'impf', 'essere', 2, 'Mia nonna ___ una donna molto paziente.'],
  [2, 'impf', 'scrivere', 5, 'Una volta le persone ___ lettere, non messaggi.'],
  [2, 'impf', 'fare', 4, 'Che cosa ___ (voi) da bambini?'],
  [2, 'fut', 'andare', 0, 'L’anno prossimo (io) ___ in Italia.'],
  [2, 'fut', 'fare', 2, 'Domani ___ bel tempo.'],
  [2, 'fut', 'venire', 4, 'Domani ___ (voi) alla festa?'],
  [2, 'fut', 'finire', 5, 'Fra due anni i miei amici ___ la scuola.'],
  [2, 'fut', 'essere', 1, 'Dopo il viaggio ___ (tu) stanco.'],
  [2, 'cond', 'volere', 0, '(Io) ___ un gelato al limone, per favore.'],
  [2, 'cond', 'dovere', 1, '___ (tu) dormire di più.'],
  [2, 'cond', 'parlare', 2, 'Al posto tuo, Marco ___ con la prof.'],
  [2, 'cond', 'potere', 3, 'Domenica (noi) ___ andare al mare.'],
  [2, 'cond', 'dare', 4, 'Mi ___ (voi) una mano?'],
  [2, 'imp', 'ascoltare', 0, 'Luca, ___ bene!'],
  [2, 'imp', 'prendere', 1, 'Signora, ___ pure una sedia!'],
  [2, 'imp', 'aprire', 3, 'Ragazzi, ___ il libro a pagina venti!'],
  [2, 'imp', 'venire', 0, 'Giulia, ___ qui, per favore!'],
  [2, 'imp', 'andare', 2, 'È una bella giornata: ___ al parco!'],
  [2, 'imp', 'fare', 0, 'Marco, ___ attenzione!'],
  [2, 'imp', 'alzarsi', 0, 'Sara, ___, è tardi!'],
  [2, 'ger', 'mangiare', 0, 'Non posso parlare, ___.'],
  [2, 'ger', 'fare', 1, 'Che cosa ___ (tu) in questo momento?'],
  [2, 'ger', 'giocare', 5, 'I bambini ___ in cortile.'],
  [2, 'ger', 'parlare', 2, 'Silenzio, la prof ___.'],
  [2, 'trap', 'partire', 2, 'Quando siamo arrivati alla stazione, il treno ___.', 'm'],
  [2, 'trap', 'mangiare', 0, 'Non avevo fame perché ___ (io) un panino.'],
  [2, 'trap', 'leggere', 2, 'Anna mi ha detto che ___ il libro.'],
  [2, 'cong', 'avere', 2, 'Penso che Luca ___ ragione.'],
  [2, 'cong', 'stare', 1, 'Spero che (tu) ___ meglio.'],
  [2, 'cong', 'arrivare', 3, 'È importante che (noi) ___ in orario.'],
  [2, 'cong', 'essere', 5, 'Credo che i miei genitori ___ a casa.'],
  [2, 'cong', 'essere', 0, 'Benché (io) ___ stanco, esco con gli amici.'],
  [2, 'cong', 'fare', 4, 'Voglio che (voi) ___ i compiti.'],
  [2, 'cong', 'partire', 1, 'Prima che (tu) ___, ti voglio salutare.'],
  [2, 'cong', 'sapere', 2, 'Non credo che Anna ___ la verità.'],
  [2, 'cong', 'capire', 5, 'Parlo piano affinché tutti ___.'],
  [3, 'cong', 'proteggere', 2, 'Spero che il comune ___ il centro storico.'],
  [3, 'cong', 'proporre', 4, 'È necessario che (voi) ___ una soluzione.'],
  [3, 'congi', 'essere', 1, 'Pensavo che (tu) ___ a casa.'],
  [3, 'congi', 'venire', 4, 'Volevo che (voi) ___ alla festa.'],
  [3, 'congi', 'avere', 0, 'Se (io) ___ più tempo, viaggerei di più.'],
  [3, 'congi', 'partire', 5, 'Temevo che i miei amici ___ senza di me.'],
  [3, 'congi', 'sapere', 3, 'Se (noi) ___ la risposta, te la diremmo.'],
  [3, 'congi', 'dormire', 2, 'Sembrava che Marco ___ ancora.'],
  [3, 'congi', 'fare', 1, 'Se (tu) ___ più sport, staresti meglio.'],
  [3, 'congi', 'sostenere', 5, 'Bisognava che tutti ___ il progetto.'],
  [3, 'congi', 'intervenire', 2, 'Se lo Stato ___, la situazione migliorerebbe.'],
  [3, 'congp', 'partire', 2, 'Penso che Laura ___ ieri.', 'f'],
  [3, 'congp', 'finire', 1, 'Spero che (tu) ___ i compiti.'],
  [3, 'congp', 'capire', 5, 'È possibile che loro non ___ la domanda.'],
  [3, 'congt', 'sapere', 0, 'Se (io) l’___ prima, sarei venuto.'],
  [3, 'congt', 'studiare', 1, 'Se (tu) ___ di più, avresti passato l’esame.'],
  [3, 'congt', 'partire', 3, 'Se (noi) ___ prima, saremmo arrivati in tempo.', 'm'],
  [3, 'condp', 'accettare', 0, 'Al posto tuo (io) ___ l’invito.'],
  [3, 'condp', 'vedere', 3, 'Con più tempo (noi) ___ anche Napoli.'],
  [3, 'condp', 'arrivare', 2, 'Luca ha detto che ___ alle otto.', 'm'],
  [3, 'condp', 'dovere', 5, 'I miei amici ___ chiamare prima.'],
  [3, 'pp', 'risolvere', 3, 'Finalmente (noi) ___ il problema.'],
  [3, 'pp', 'travolgere', 2, 'La valanga ___ due sciatori.'],
  [3, 'pp', 'intervenire', 5, 'I pompieri ___ subito.', 'm'],
  [3, 'pres', 'produrre', 2, 'Questa azienda ___ biciclette.'],
  [3, 'cond', 'abolire', 0, '(Io) non ___ il Palio.'],
  [3, 'impf', 'stupirsi', 0, 'Ogni volta (io) ___ di quanto fosse bella Venezia.']
];
const VB_KEY = 'daje-verben-v1';
const VB_STATE = Object.assign({ band: 1, group: 'reg', tense: 'pres', verb: 'parlare', mode: 'table', quiz: null, checked: false, answers: [] }, (() => {
  try {
    const x = JSON.parse(localStorage.getItem(VB_KEY) || '{}');
    return { band: [1, 2, 3].includes(x.band) ? x.band : 1, mode: x.mode || 'table', selbst: x.selbst };
  } catch (e) {
    return {};
  }
})());
const vbSave = () => {
  try {
    localStorage.setItem(VB_KEY, JSON.stringify({ band: VB_STATE.band, mode: VB_STATE.mode, selbst: VB_STATE.selbst }));
  } catch (e) {}
};
const vbNorm = x => String(x).normalize('NFC').toLocaleLowerCase().replace(/[’‘ʼ′`´]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?,;]+$/, '');
const vbPlain = x => vbNorm(x).normalize('NFD').replace(/[̀-ͯ]/g, '');
/* Akzent als Apostroph getippt („sara'“, „E'“ für sarà, È): gilt als richtig, die Rückmeldung zeigt die Schreibung mit Akzent. */
const VB_APOS = { à: 'a', è: 'e', é: 'e', ì: 'i', í: 'i', ò: 'o', ó: 'o', ù: 'u', ú: 'u' };
const vbApos = x => x.replace(/[àèéìíòóùú](?!\p{L})/gu, c => VB_APOS[c] + "'");
const vbOk = st => st === 'ok' || st === 'apos';
function vbJudge(forms, raw) {
  const v = vbNorm(raw);
  if (!v) return 'empty';
  if (forms.some(f => vbNorm(f) === v)) return 'ok';
  if (/'/.test(v) && forms.some(f => vbApos(vbNorm(f)) === v)) return 'apos';
  if (forms.some(f => vbPlain(f) === vbPlain(v))) return 'accent';
  return 'wrong';
}
/* Woran lag es? (Build 9, S9-09) Nur für falsche Eingaben: fehlendes oder falsches Hilfsverb, Form einer anderen Person,
   ein Buchstabe falsch/vertauscht, falsche Endung. ctx = { verb, tense, p } (optional). Gibt { kind, msg } oder null. */
function vbNear(a, b) {
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4 || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
function vbDiagnose(forms, raw, ctx) {
  const v = vbNorm(raw);
  if (!v) return null;
  const fs = forms.map(vbNorm);
  if (fs.includes(v)) return null;
  const last = x => x.split(' ').pop(),
    head = x => x.split(' ').slice(0, -1).join(' ');
  const compound = fs.some(f => f.includes(' '));
  if (compound && !v.includes(' ') && fs.some(f => f.includes(' ') && (last(f) === v || vbPlain(last(f)) === vbPlain(v) || vbNear(last(f), v))))
    return { kind: 'aux', msg: 'Hier fehlt das Hilfsverb (avere oder essere) vor dem Partizip.' };
  if (compound && v.includes(' ') && fs.some(f => f.includes(' ') && last(f) === last(v) && head(f) !== head(v)))
    return { kind: 'auxwrong', msg: 'Das Partizip stimmt. Prüfe das Hilfsverb.' };
  if (ctx && ctx.verb && ctx.verb.tenses?.[ctx.tense]) {
    const persons = vbPersons(ctx.tense);
    const other = ctx.verb.tenses[ctx.tense].findIndex((f, i) => i !== ctx.p && f.some(x => vbNorm(x) === v));
    if (other >= 0) return { kind: 'person', msg: `Das ist die Form für „${persons[other]}“ – gesucht: „${persons[ctx.p]}“.`, html: `Das ist die Form für<i lang="it"> ${persons[other]}</i> – gesucht:<i lang="it"> ${persons[ctx.p]}</i>` };
  }
  // Build 42 (L41-22): Stimmt der Stamm und nur die Endung nicht (parlono statt parlano), ist es die Endung, kein Tippfehler
  if (ctx && ctx.verb && ctx.verb.tenses?.[ctx.tense] && !compound) {
    const stamm = String(ctx.verb.inf || '').replace(/(?:arsi|ersi|irsi|are|ere|ire)$/, '');
    if (stamm.length >= 2 && fs.some(f => f.startsWith(stamm) && v.startsWith(stamm) && f !== v) && v.length > stamm.length)
      return { kind: 'ending', msg: `Prüfe die Endung für „${vbPersons(ctx.tense)[ctx.p]}“.` };
  }
  if (fs.some(f => vbNear(f, v))) return { kind: 'typo', msg: 'Fast: Ein Buchstabe ist falsch, fehlt oder ist vertauscht.' };
  if (fs.some(f => { let i = 0; while (i < f.length && f[i] === v[i]) i++; return i >= 3 && i >= f.length - 3 && Math.abs(f.length - v.length) <= 2; }))
    return { kind: 'ending', msg: 'Der Stamm stimmt. Prüfe die Endung.' };
  return null;
}
const vbTenseName = k => (VB_TENSES.find(t => t[0] === k) || [k, k])[1];
const vbTensesFor = band => VB_TENSES.filter(t => t[2] <= band);
const vbList = () => vbAlle().filter(v => v.band <= VB_STATE.band && (VB_STATE.group === 'all' || v.group === VB_STATE.group) && v.tenses[VB_STATE.tense]);
const vbCurrent = () => vbList().find(v => v.inf === VB_STATE.verb) || vbList()[0] || vbAlle()[0];
const vbShuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const vbVerb = inf => vbAlle().find(v => v.inf === inf);
/* Je nach Können: Verben mit Fehlern kommen öfter dran (pro Gerät gespeichert, Fehler zählen doppelt, Treffer bauen ab). */
const VB_ERR_KEY = 'daje-verben-fehler-v1';
let vbErr = (() => {
  try {
    const x = JSON.parse(localStorage.getItem(VB_ERR_KEY) || '{}');
    return x && typeof x === 'object' ? x : {};
  } catch (e) {
    return {};
  }
})();
function vbMark(inf, ok) {
  const n = vbErr[inf] || 0;
  const m = ok ? n - 1 : Math.min(6, n + 2);
  if (m > 0) vbErr[inf] = m;
  else delete vbErr[inf];
  try {
    localStorage.setItem(VB_ERR_KEY, JSON.stringify(vbErr));
  } catch (e) {}
}
const vbWeight = inf => 1 + 2 * (vbErr[inf] || 0);
/* Gewichtet mischen: Verben mit Fehlern stehen eher vorn. */
const vbWShuffle = (a, inf) => a.map(x => [Math.pow(Math.random(), 1 / vbWeight(inf(x))), x]).sort((p, q) => q[0] - p[0]).map(x => x[1]);
const vbPick = verbs => {
  let r = Math.random() * verbs.reduce((s, v) => s + vbWeight(v.inf), 0);
  for (const v of verbs) if ((r -= vbWeight(v.inf)) <= 0) return v;
  return verbs[verbs.length - 1];
};
/* Tipp: Anfang der Form zeigen (Hilfsverb ganz, vom Wort etwa ein Drittel). */
const vbHint = f => {
  const parts = f.split(' ');
  const last = parts.pop();
  return [...parts, last.slice(0, Math.max(2, Math.ceil(last.length / 3)))].join(' ') + '…';
};
const VB_ACCENTS = ['à', 'è', 'é', 'ì', 'ò', 'ù', "'"];
const vbKeys = () => `<div class="vb-keys" aria-label="Akzente einfügen">${VB_ACCENTS.map(a => `<button type="button" class="vb-key" data-vb-key="${a}" tabindex="-1">${a}</button>`).join('')}</div>`;
/* Rückmeldung als HTML: fester Text und italienische Form getrennt (übersetzbar, richtige Aussprache beim Vorlesen). */
const vbFeedback = (st, forms, raw, ctx) => {
  const f = x => ` <b lang="it">${esc(x)}</b>`;
  if (st === 'ok' || st === 'apos' || st === 'accent' || raw === undefined || !vbNorm(raw)) return st === 'ok' ? 'Richtig' : st === 'apos' ? 'Richtig. Mit Akzent:' + f(forms[0]) : st === 'accent' ? 'Fast: Prüfe den Akzent.' + f(forms[0]) : 'Lösung:' + f(forms.join(' / '));
  // Falsch (Build 9, S9-09): eigene Antwort, Lösung und – wenn erkennbar – woran es lag, wie im Wortschatz
  const d = vbDiagnose(forms, raw, ctx);
  return `<span class="vb-fb-sol">Lösung:${f(forms.join(' / '))}</span>${ctx && ctx.tabelle ? '' /* steht im Feld daneben */ : ` <span class="vb-fb-yours">Deine Antwort: <s lang="it">${esc(raw)}</s></span>`}${d ? ` <span class="vb-fb-why">${d.html || esc(d.msg)}</span>` : ''}`;
};
/* CSS-Klasse der Rückmeldung (Apostroph statt Akzent zählt als richtig). */
const vbCls = st => (st === 'apos' ? 'ok' : st);

const VB_MODES = [
  ['table', 'Tabelle', 'Alle Formen einer Zeit'],
  ['quiz', 'Blitzrunde', 'Zehn Formen tippen'],
  ['sent', 'Im Satz', 'Form in den Satz schreiben'],
  ['choice', 'Welche Form?', 'Passende Form antippen'],
  ['aux', 'Hilfsverb', 'avere oder essere + Partizip']
];

function vbErrLine() {
  const list = Object.keys(vbErr).filter(inf => vbVerb(inf) && vbVerb(inf).band <= VB_STATE.band).sort((a, b) => vbErr[b] - vbErr[a]).slice(0, 8);
  return list.length ? `<p class="small muted vb-err"><span>Kommen öfter dran, bis sie sitzen:</span> <span lang="it">${list.map(esc).join(', ')}</span></p>` : '';
}
/* Build 11 (AL-11): In der Tabelle ist die Verbliste (bis zu 70 Verben) eingeklappt; die Tabelle steht sofort darunter.
   Nach der Wahl eines Verbs klappt die Liste wieder zu. */
let vbPickOpen = false;
document.addEventListener('toggle', e => {
  if (!e.target.classList?.contains('vb-pick')) return;
  vbPickOpen = e.target.open;
  const h = e.target.querySelector('.vb-pick-hint');
  if (h) h.textContent = vbPickOpen ? 'Liste schließen' : 'anderes wählen';
}, true);
function vbCtrl() {
  const m = VB_STATE.mode;
  const bands = `<div class="ws-seg vb-band" role="tablist" aria-label="Lernjahr">${VB_BANDS.map(([b, l]) => `<button role="tab" aria-selected="${VB_STATE.band === b}" data-vb="band" data-v="${b}">${l}<small class="band-grade">Klasse ${b + 7}</small></button>`).join('')}</div>`;
  const modes = `<div class="vb-modes" role="tablist" aria-label="Übung">${VB_MODES.map(([k, l, d]) => `<button role="tab" class="vb-mode-btn ${m === k ? 'on' : ''}" aria-selected="${m === k}" data-vb="mode" data-v="${k}"><b>${l}</b><small>${d}</small></button>`).join('')}</div>`;
  const showGroup = ['table', 'quiz', 'aux'].includes(m);
  const showTense = ['table', 'quiz', 'sent', 'choice'].includes(m);
  const tenses = vbTensesFor(VB_STATE.band);
  const tAll = m === 'table' ? '' : `<button type="button" class="vb-chip ${VB_STATE.tense === 'mix' ? 'on' : ''}" aria-pressed="${VB_STATE.tense === 'mix'}" data-vb="tense" data-v="mix">Gemischt</button>`;
  // Build 37 (D36-23): „Alle“ zuerst – vorher stand es allein in der zweiten Zeile
  const g = [...VB_GROUPS.filter(x => x[0] === 'all'), ...VB_GROUPS.filter(x => x[0] !== 'all')].map(([k, l]) => `<button type="button" class="vb-chip ${VB_STATE.group === k ? 'on' : ''}" aria-pressed="${VB_STATE.group === k}" data-vb="group" data-v="${k}">${l}</button>`).join('');
  const t = tAll + tenses.map(([k, l, b]) => `<button type="button" class="vb-chip ${VB_STATE.tense === k ? 'on' : ''} ${b === VB_STATE.band && b > 1 ? 'new' : ''}" aria-pressed="${VB_STATE.tense === k}" data-vb="tense" data-v="${k}">${l}</button>`).join('');
  const v = m === 'table' ? vbList().map(x => `<button type="button" class="vb-verb ${vbCurrent().inf === x.inf ? 'on' : ''} ${x.band === VB_STATE.band && x.band > 1 ? 'new' : ''}" aria-pressed="${vbCurrent().inf === x.inf}" data-vb="verb" data-v="${x.inf}">${x.inf}</button>`).join('') : '';
  return `${bands}${modes}<section class="vb-ctrl glass">${showGroup ? `<div class="vb-row"><span class="vb-label">Verben</span><div class="vb-chips">${g}</div></div>` : ''}${showTense ? `<div class="vb-row"><span class="vb-label">Zeit</span><div class="vb-chips">${t}</div></div>` : ''}${v ? `<details class="vb-row vb-pick"${vbPickOpen ? ' open' : ''}><summary><span class="vb-label">Verb</span><b lang="it">${vbCurrent().inf}</b><span class="vb-pick-hint">${vbPickOpen ? 'Liste schließen' : 'anderes wählen'}</span></summary><div class="vb-chips vb-verbs">${v}</div></details>` : ''}<p class="small muted vb-legend">${VB_STATE.band > 1 ? '<span><i class="vb-neu-punkt" aria-hidden="true"></i>Neu in diesem Lernjahr.</span> ' : ''}<span>Die Auswahl enthält alles bis einschließlich:</span> <b>${VB_BANDS[VB_STATE.band - 1][1]}</b></p>${vbErrLine()}</section>`;
}
function vbTable() {
  const v = vbCurrent(),
    forms = v.tenses[VB_STATE.tense],
    persons = vbPersons(VB_STATE.tense);
  const rows = persons.map((p, i) => {
    const st = VB_STATE.checked ? vbJudge(forms[i], VB_STATE.answers[i] || '') : '';
    const msg = !VB_STATE.checked ? '' : vbFeedback(st, forms[i], VB_STATE.answers[i] || '', { verb: v, tense: VB_STATE.tense, p: i, tabelle: true });
    return `<tr class="vb-r ${vbCls(st)}"><th scope="row">${p}</th><td><input class="vb-in" data-vb-in="${i}" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="it" value="${esc(VB_STATE.answers[i] || '')}" ${VB_STATE.checked ? 'readonly' : ''} aria-label="${p}"></td><td class="vb-fb" role="status">${msg}</td></tr>`;
  }).join('');
  const ok = VB_STATE.checked ? persons.filter((_, i) => vbOk(vbJudge(forms[i], VB_STATE.answers[i] || ''))).length : 0;
  const auxNote = ['pp', 'trap', 'congp', 'congt', 'condp'].includes(VB_STATE.tense) ? ` · mit ${v.aux}${v.auxAlt ? ' oder ' + v.auxAlt : ''}` : '';
  return `<section class="vb-card glass"><div class="vb-head"><div><div class="eyebrow">${vbTenseName(VB_STATE.tense)}</div><h2 lang="it">${v.inf}</h2><p class="muted">${esc(v.de)}${auxNote}</p></div><button type="button" class="speak-btn" data-vb="speak" aria-label="Aussprache anhören"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg></button></div>
  <form id="vb-form" novalidate><table class="vb-table"><tbody>${rows}</tbody></table>${VB_STATE.checked ? '' : vbKeys()}
  <div class="vb-actions">${VB_STATE.checked ? `<div class="vb-score" role="status"><b>${ok} von ${persons.length}</b> richtig</div><button type="button" class="button primary" data-vb="next">Nächstes Verb</button><button type="button" class="button secondary" data-vb="again">Noch einmal</button>` : '<button class="button primary" type="submit">Formen prüfen</button><button type="button" class="button secondary" data-vb="reveal">Lösung zeigen</button>'}</div></form></section>`;
}
/* Runden: Blitzrunde (Verb + Person), Im Satz, Welche Form?, Hilfsverb */
function vbItems(mode) {
  const band = VB_STATE.band;
  const tenses = VB_STATE.tense === 'mix' ? vbTensesFor(band).map(t => t[0]) : [VB_STATE.tense];
  if (mode === 'sent' || mode === 'choice') {
    let pool = VB_SENT.filter(s => s[0] <= band && tenses.includes(s[1]) && vbVerb(s[2]) && vbVerb(s[2]).tenses[s[1]]);
    if (pool.length < 4) pool = VB_SENT.filter(s => s[0] <= band && vbVerb(s[2]).tenses[s[1]]);
    // neueste Inhalte bevorzugen: Sätze des gewählten Bands zuerst
    pool = [...vbWShuffle(pool.filter(s => s[0] === band), s => s[2]), ...vbWShuffle(pool.filter(s => s[0] !== band), s => s[2])].slice(0, 10);
    return vbShuffle(pool).map(([b, tense, inf, p, text, g]) => {
      const verb = vbVerb(inf);
      return { verb, tense, p, text, g: g || '', forms: vbGenderForms(verb, verb.tenses[tense][p], g) };
    });
  }
  const verbs = vbAlle().filter(v => v.band <= band && (VB_STATE.group === 'all' || v.group === VB_STATE.group));
  const items = [];
  for (let i = 0; i < 10 && verbs.length; i++) {
    const verb = vbPick(verbs);
    if (mode === 'aux') {
      items.push({ verb, tense: 'pp', p: 0, forms: verb.pps.flatMap(x => [x, ...(verb.aux === 'essere' || verb.auxAlt === 'essere' ? [x.replace(/o$/, 'a')] : [])]) });
      continue;
    }
    const ts = tenses.filter(t => verb.tenses[t]);
    if (!ts.length) { i--; continue; }
    const tense = ts[Math.floor(Math.random() * ts.length)];
    const p = Math.floor(Math.random() * vbPersons(tense).length);
    items.push({ verb, tense, p, forms: verb.tenses[tense][p] });
  }
  return items;
}
/* Antwortmöglichkeiten: richtige Form, dieselbe Person in anderen Zeiten, andere Personen derselben Zeit.
   Bei festgelegtem Geschlecht (c.g) stehen auch die falschen Möglichkeiten im passenden Geschlecht; ist es offen,
   gelten beide Formen als richtig und keine von beiden wird als falsche Möglichkeit angeboten. */
function vbOptions(c) {
  const right = c.forms[0];
  const pool = [];
  const first = forms => vbGenderForms(c.verb, forms, c.g)[0] || forms[0];
  vbTensesFor(VB_STATE.band).forEach(([t]) => {
    if (t !== c.tense && c.verb.tenses[t] && c.verb.tenses[t][c.p] && t !== 'imp') pool.push(first(c.verb.tenses[t][c.p]));
  });
  c.verb.tenses[c.tense].forEach((f, i) => i !== c.p && pool.push(first(f)));
  const wrong = vbShuffle([...new Set(pool)].filter(f => !c.forms.some(r => vbNorm(r) === vbNorm(f)))).slice(0, 3);
  return vbShuffle([right, ...wrong]);
}
function vbRound() {
  const m = VB_STATE.mode;
  const q = VB_STATE.quiz;
  const intro = {
    quiz: ['Blitzrunde', 'Zehn Formen, ein Ziel.', 'Du bekommst Verb, Person und Zeit und tippst die passende Form.'],
    sent: ['Im Satz', 'Die Form im Zusammenhang.', 'Setze das Verb in der richtigen Form in den Satz. Die Zeit steht dabei.'],
    choice: ['Welche Form?', 'Antippen statt tippen.', 'Wähle die Form, die in den Satz passt. Gut für Congiuntivo und Zeitenwahl.'],
    aux: ['Hilfsverb und Partizip', 'avere oder essere?', 'Wähle zuerst das Hilfsverb, dann schreibst du das Partizip.']
  }[m];
  if (!q || q.done || q.mode !== m) {
    // Ergebnis wie überall (views.js ergebnisMedaille/ergebnisLob): Medaille, Lob, „Fehler wiederholen“, „Neue Runde“
    if (q && q.done && q.mode === m) {
      const miss = q.missed?.length || 0;
      return `<section class="vb-card glass vb-quiz erg" role="status"><div class="eyebrow">${intro[0]}</div>${ergebnisMedaille(q.good, q.total)}<h2>${ergebnisLob(q.good, q.total)}</h2><div class="vb-actions">${miss ? `<button type="button" class="button primary large" data-vb="quiz-retry">Fehler wiederholen (${miss})</button>` : ''}<button type="button" class="button ${miss ? 'secondary' : 'primary'} large" data-vb="quiz-start">Neue Runde</button></div></section>`;
    }
    return `<section class="vb-card glass vb-quiz"><div class="eyebrow">${intro[0]}</div><h2>${intro[1]}</h2><p class="muted">${intro[2]}</p><div class="vb-actions"><button type="button" class="button primary large" data-vb="quiz-start">Runde starten</button></div></section>`;
  }
  const c = q.items[q.i];
  const st = q.checked ? q.res : '';
  const bar = `<div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:${(100 * q.i) / q.total}%"></div></div>`;
  const label = `${vbTenseName(c.tense)} · ${q.i + 1} / ${q.total}`;
  const next = `<button type="button" class="button primary" data-vb="quiz-next">${q.i + 1 === q.total ? 'Ergebnis' : 'Weiter'}</button>`;
  const fb = q.checked ? `<div class="vb-fb ${vbCls(st)}" role="status">${q.tried && vbOk(st) ? 'Richtig – mit Tipp.' : vbFeedback(st, c.forms, q.mode === 'choice' ? undefined : q.answer, { verb: c.verb, tense: c.tense, p: c.p })}</div>` : q.tryMsg ? `<div class="vb-fb hint" role="status"><span>${q.tryHTML || esc(q.tryMsg)}</span> <span>Versuch es noch einmal.</span></div>` : '';
  const hint = !q.checked && !q.hint ? '<button type="button" class="quiet" data-vb="hint">Tipp</button>' : q.hint && !q.checked ? `<span class="vb-hint" lang="it">${esc(vbHint(c.forms[0]))}</span>` : '';
  if (m === 'aux') {
    const auxPick = q.aux
      ? `<p class="vb-auxres ${vbAuxOk(c.verb, q.aux) ? 'ok' : 'wrong'}">${vbAuxOk(c.verb, q.aux) ? 'Richtig: ' : 'Nein, '}<b lang="it">${c.verb.auxAlt ? esc(q.aux) : c.verb.aux}</b>${c.verb.auxAlt ? ` (auch <span lang="it">${q.aux === c.verb.aux ? c.verb.auxAlt : c.verb.aux}</span> ist möglich)` : vbAuxOk(c.verb, q.aux) ? '' : ' ist richtig.'}</p>`
      : `<div class="vb-two"><button type="button" class="button secondary large" data-vb="aux-pick" data-v="avere">avere</button><button type="button" class="button secondary large" data-vb="aux-pick" data-v="essere">essere</button></div>`;
    return `<section class="vb-card glass vb-quiz">${bar}<div class="eyebrow">Passato prossimo · ${q.i + 1} / ${q.total}</div><h2 lang="it">${c.verb.inf}</h2><p class="muted">${esc(c.verb.de)}</p>${auxPick}${q.aux ? `<form id="vb-qform" novalidate><label class="vb-plabel">Partizip<input class="vb-in vb-big" id="vb-q" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="it" value="${esc(q.answer || '')}" ${q.checked ? 'readonly' : ''}></label>${q.checked ? '' : vbKeys()}<div class="vb-actions">${q.checked ? fb + next : fb + '<button class="button primary" type="submit">Prüfen</button>' + hint}</div></form>` : ''}</section>`;
  }
  if (m === 'choice') {
    const opts = q.opts || (q.opts = vbOptions(c));
    const parts = c.text.split('___');
    const shown = q.checked ? `<b class="vb-gapfill ${st}" lang="it">${esc(c.forms[0])}</b>` : '<span class="vb-gap">___</span>';
    return `<section class="vb-card glass vb-quiz">${bar}<div class="eyebrow">${label}</div><p class="vb-sentence" lang="it">${esc(parts[0])}${shown}${esc(parts[1] || '')}</p><p class="muted">(${c.verb.inf}${c.tense === 'imp' ? ', ' + VB_IMP_PERSONS[c.p] : ''})</p><div class="vb-opts">${opts.map(o => `<button type="button" class="vb-opt ${q.checked ? (c.forms.includes(o) ? 'ok' : o === q.answer ? 'wrong' : '') : ''}" data-vb="pick" data-v="${esc(o)}" ${q.checked ? 'disabled' : ''} lang="it">${esc(o)}</button>`).join('')}</div><div class="vb-actions">${q.checked ? fb + next : ''}</div></section>`;
  }
  if (m === 'sent') {
    const parts = c.text.split('___');
    return `<section class="vb-card glass vb-quiz">${bar}<div class="eyebrow">${label}</div><form id="vb-qform" novalidate><p class="vb-sentence" lang="it">${esc(parts[0])}<input class="vb-in vb-inline" id="vb-q" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="it" value="${esc(q.answer || '')}" ${q.checked ? 'readonly' : ''} aria-label="Verbform" size="${Math.max(8, c.forms[0].length + 2)}">${esc(parts[1] || '')}</p><p class="muted">(<span lang="it">${c.verb.inf}</span>${c.tense === 'imp' ? ', ' + VB_IMP_PERSONS[c.p] : ''})</p>${q.checked ? '' : vbKeys()}<div class="vb-actions">${q.checked ? fb + next : fb + '<button class="button primary" type="submit">Prüfen</button>' + hint}</div></form></section>`;
  }
  return `<section class="vb-card glass vb-quiz">${bar}<div class="eyebrow">${label}</div><h2 lang="it">${c.verb.inf}</h2><p class="muted">${esc(c.verb.de)}</p><div class="vb-person">${vbPersons(c.tense)[c.p]}</div><form id="vb-qform" novalidate><input class="vb-in vb-big" id="vb-q" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" lang="it" value="${esc(q.answer || '')}" ${q.checked ? 'readonly' : ''} aria-label="Form">${q.checked ? '' : vbKeys()}<div class="vb-actions">${q.checked ? fb + next : fb + '<button class="button primary" type="submit">Prüfen</button>' + hint}</div></form></section>`;
}
/* Build 67: Läuft eine Runde (Verben, Zahlen), steht nur die Aufgabe da. „Auswahl ändern“ holt die Einstellungen zurück,
   die Runde läuft dabei weiter, bis etwas anderes gewählt wird. */
const rundenKopf = (titel, sub, attr) => `<header class="page-head runde-kopf"><div><h1>${titel}</h1><p>${sub}</p></div><button type="button" class="button secondary" ${attr}>Auswahl ändern</button></header>`;
const vbLaeuft = () => VB_STATE.mode !== 'table' && !!VB_STATE.quiz && !VB_STATE.quiz.done && VB_STATE.quiz.mode === VB_STATE.mode && !VB_STATE.quiz.offen;
function verbsPage() {
  if (eigenesLernjahr(VB_STATE)) VB_STATE.quiz = null;
  VB_STATE.answers = VB_STATE.answers || [];
  if (VB_STATE.tense !== 'mix' && !vbTensesFor(VB_STATE.band).some(t => t[0] === VB_STATE.tense)) VB_STATE.tense = 'pres';
  if (VB_STATE.mode === 'table' && VB_STATE.tense === 'mix') VB_STATE.tense = 'pres';
  if (VB_STATE.mode === 'table' && !vbList().length) VB_STATE.group = 'all';
  const laeuft = vbLaeuft();
  $('main').innerHTML = laeuft ? `<div class="page vb-page is-runde">${rundenKopf(VB_MODES.find(x => x[0] === VB_STATE.mode)[1], `${VB_STATE.band}. Lernjahr`, 'data-vb="auswahl"')}${vbRound()}</div>` : `<div class="page vb-page"><button class="quiet back-link" data-nav="grammatik">Grammatik</button><header class="page-head"><div class="eyebrow">VERBEN</div><h1 lang="it">Verbi.</h1><p>Wähle dein Lernjahr, dann eine Übungsart. Zeiten und Verben kommen Schritt für Schritt dazu.</p></header>
  ${vbCtrl()}
  ${VB_STATE.mode === 'table' ? vbTable() : vbRound()}</div>`;
  // Build 52: Am Handy sind Verben und Zeiten je eine wischbare Reihe – die Wahl steht nach dem Aufbau im Blick
  for (const r of document.querySelectorAll('.vb-ctrl .vb-chips')) {
    const on = r.querySelector('.on');
    if (on && r.scrollWidth > r.clientWidth) r.scrollLeft = Math.max(0, on.offsetLeft - r.offsetLeft - 40);
  }
  if (!autoFocusOK()) return;
  if (!VB_STATE.checked && VB_STATE.mode === 'table') document.querySelector('[data-vb-in="0"]')?.focus({ preventScroll: true });
  const q = VB_STATE.quiz;
  if (VB_STATE.mode !== 'table' && q && !q.done && !q.checked) document.getElementById('vb-q')?.focus({ preventScroll: true });
  // Nach dem Prüfen: „Weiter“ bzw. „Nächstes Verb“ in den Fokus, damit die Eingabetaste weiterführt.
  if (VB_STATE.mode === 'table' ? VB_STATE.checked : q && !q.done && q.checked) document.querySelector('[data-vb="quiz-next"],[data-vb="next"]')?.focus({ preventScroll: true });
}
function vbQuizStart(again) {
  // „Fehler wiederholen“: dieselben Aufgaben noch einmal, neu gemischt (Antwortmöglichkeiten werden neu gezogen).
  const items = again ? vbShuffle(again) : vbItems(VB_STATE.mode);
  VB_STATE.quiz = { mode: VB_STATE.mode, items, i: 0, good: 0, total: items.length, checked: false, answer: '', done: !items.length, missed: [] };
  if (typeof weiterMerken === 'function') weiterMerken({ k: 'verben', band: VB_STATE.band, mode: VB_STATE.mode });
}
/* Tabelle: Eingabetaste springt in die nächste Zeile; erst in der letzten Zeile wird geprüft. */
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.matches?.('[data-vb-in]')) return;
  const next = document.querySelector(`[data-vb-in="${Number(e.target.dataset.vbIn) + 1}"]:not([readonly])`);
  if (!next) return;
  e.preventDefault();
  next.focus();
  next.select();
});
document.addEventListener('focusin', e => {
  if (e.target.matches?.('[data-vb-in]')) e.target.enterKeyHint = document.querySelector(`[data-vb-in="${Number(e.target.dataset.vbIn) + 1}"]`) ? 'next' : 'done';
});
let vbLastInput = null;
document.addEventListener('focusin', e => {
  if (e.target.matches?.('.vb-in')) vbLastInput = e.target;
});
document.addEventListener('click', e => {
  const k = e.target.closest('[data-vb-key]');
  if (k) {
    e.preventDefault();
    const inp = vbLastInput && document.contains(vbLastInput) ? vbLastInput : document.querySelector('.vb-in:not([readonly])');
    if (!inp || inp.readOnly) return;
    const a = inp.selectionStart ?? inp.value.length, b = inp.selectionEnd ?? inp.value.length;
    inp.value = inp.value.slice(0, a) + k.dataset.vbKey + inp.value.slice(b);
    inp.setSelectionRange(a + 1, a + 1);
    inp.focus();
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    return;
  }
  const b = e.target.closest('[data-vb]');
  if (!b || !document.querySelector('.vb-page')) return;
  const a = b.dataset.vb,
    v = b.dataset.v;
  const redraw = () => {
    VB_STATE.answers = [];
    VB_STATE.checked = false;
    verbsPage();
  };
  if (a === 'band') { VB_STATE.band = Number(v); VB_STATE.selbst = Math.min(3, klassenLernjahr()); VB_STATE.quiz = null; vbSave(); return redraw(); }
  if (a === 'group') { VB_STATE.group = v; VB_STATE.quiz = null; return redraw(); }
  if (a === 'tense') { VB_STATE.tense = v; VB_STATE.quiz = null; return redraw(); }
  if (a === 'verb') { VB_STATE.verb = v; vbPickOpen = false; return redraw(); }
  if (a === 'mode') {
    VB_STATE.mode = v; VB_STATE.quiz = null; vbSave(); redraw();
    // Build 11 (AL-11): Nach der Wahl der Übungsart steht die Übung (Zeit, Verb, Tabelle) oben im Bild, nicht der Seitenkopf.
    // Build 12 (S12-11): Passt die Tabelle darunter nicht mehr ins Bild (iPhone SE), steht die Tabellenkarte oben.
    const c = document.querySelector('.vb-page .vb-ctrl');
    const t = v === 'table' ? document.querySelector('.vb-page #vb-form')?.closest('.vb-card') : null;
    const ziel = t && c && t.getBoundingClientRect().bottom - c.getBoundingClientRect().top > innerHeight - 24 ? t : c;
    if (ziel && (ziel !== c || c.getBoundingClientRect().top > innerHeight * 0.4)) ziel.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    return;
  }
  if (a === 'speak') {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(vbCurrent().inf);
    u.lang = 'it-IT'; u.voice = pickVoice('it-IT'); u.rate = 0.9; speechSynthesis.speak(u);
    return;
  }
  if (a === 'again') return redraw();
  if (a === 'next') {
    const l = vbList(), i = l.findIndex(x => x.inf === vbCurrent().inf);
    VB_STATE.verb = l[(i + 1) % l.length].inf;
    return redraw();
  }
  if (a === 'reveal') {
    VB_STATE.verb = vbCurrent().inf;
    VB_STATE.answers = vbCurrent().tenses[VB_STATE.tense].map(f => f[0]);
    VB_STATE.checked = true;
    window.dajeUebung?.("verben"); // zählt als Lernaktivität (Wochenbalken, Serie)
    return verbsPage();
  }
  const q = VB_STATE.quiz;
  const toCard = () => (vbLaeuft() ? window.scrollTo(0, 0) : document.querySelector('.vb-quiz')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  if (a === 'quiz-start') { vbQuizStart(); verbsPage(); return toCard(); }
  if (a === 'quiz-retry' && q?.missed?.length) { vbQuizStart(q.missed); verbsPage(); return toCard(); }
  if (!q) return;
  if (a === 'auswahl') { q.offen = true; verbsPage(); return window.scrollTo(0, 0); }
  if (a === 'hint') { q.hint = true; return verbsPage(); }
  if (a === 'aux-pick') { q.aux = v; return verbsPage(); }
  if (a === 'pick') {
    const c = q.items[q.i];
    q.answer = v;
    q.res = c.forms.includes(v) ? 'ok' : 'wrong';
    vbMark(c.verb.inf, q.res === 'ok');
    if (q.res === 'ok') q.good++;
    else q.missed.push(c);
    q.checked = true;
    window.dajeUebung?.("verben"); // zählt als Lernaktivität (Wochenbalken, Serie)
    window.dajeHaptik?.(q.res === 'ok' ? 'richtig' : 'falsch'); // nur iOS-App
    return verbsPage();
  }
  if (a === 'quiz-next') {
    q.i++; q.checked = false; q.answer = ''; q.hint = false; q.aux = null; q.opts = null; q.tried = false; q.tryMsg = ''; q.tryHTML = '';
    if (q.i >= q.total) q.done = true;
    verbsPage();
    return toCard();
  }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.matches?.('[data-vb-in]')) VB_STATE.answers[Number(t.dataset.vbIn)] = t.value;
  if (t.id === 'vb-q' && VB_STATE.quiz) VB_STATE.quiz.answer = t.value;
});
document.addEventListener('submit', e => {
  if (e.target.id === 'vb-form') {
    e.preventDefault();
    document.querySelectorAll('[data-vb-in]').forEach(i => (VB_STATE.answers[Number(i.dataset.vbIn)] = i.value));
    VB_STATE.verb = vbCurrent().inf;
    VB_STATE.checked = true;
    window.dajeUebung?.("verben"); // zählt als Lernaktivität (Wochenbalken, Serie)
    const forms = vbCurrent().tenses[VB_STATE.tense];
    const allOk = forms.every((f, i) => vbOk(vbJudge(f, VB_STATE.answers[i] || '')));
    vbMark(VB_STATE.verb, allOk);
    if (typeof weiterMerken === 'function') weiterMerken({ k: 'verben', band: VB_STATE.band, mode: 'table' });
    window.dajeHaptik?.(allOk ? 'richtig' : 'falsch'); // nur iOS-App
    verbsPage();
  }
  if (e.target.id === 'vb-qform') {
    e.preventDefault();
    const q = VB_STATE.quiz, c = q.items[q.i];
    q.answer = document.getElementById('vb-q').value;
    q.res = vbJudge(c.forms, q.answer);
    if (q.res === 'empty') return document.getElementById('vb-q')?.focus();
    // Hilfsverb-Übung: nur richtig, wenn auch das Hilfsverb stimmt
    if (q.mode === 'aux' && !vbAuxOk(c.verb, q.aux) && vbOk(q.res)) q.res = 'wrong';
    // Erst ein Hinweis, dann die Lösung (Build 9, S9-09; wie Wortschatz und Lücken): Akzent, Hilfsverb, Person, Tippfehler, Endung
    if (!vbOk(q.res) && !q.tried) {
      const d = q.res === 'accent' ? { msg: 'Fast: Prüfe den Akzent.' } : q.mode === 'aux' && !vbAuxOk(c.verb, q.aux) ? null : vbDiagnose(c.forms, q.answer, { verb: c.verb, tense: c.tense, p: c.p });
      if (d) {
        q.tried = true;
        q.tryMsg = d.msg;
        q.tryHTML = d.html || '';
        verbsPage();
        return document.getElementById('vb-q')?.focus({ preventScroll: true });
      }
    }
    vbMark(c.verb.inf, vbOk(q.res));
    if (vbOk(q.res)) q.good++;
    else q.missed.push(c);
    q.checked = true;
    window.dajeUebung?.("verben"); // zählt als Lernaktivität (Wochenbalken, Serie)
    window.dajeHaptik?.(vbOk(q.res) ? 'richtig' : 'falsch'); // nur iOS-App
    verbsPage();
  }
});
if (typeof module !== 'undefined') vbAlle(), (module.exports = { VB_VERBS, VB_SENT, VB_STATE, vbJudge, vbOptions, vbItems, vbGenderForms, vbAuxOk, vbDiagnose, vbFeedback });
