import extra from "./coringa-extra.js";
export default { nome: "Coringa", refino: true, fios: "assets/pele/coringa-fios.json", iris: "assets/pele/coringa-iris.jpg", base: "assets/pele/coringa-", claude: "assets/coringa-claude.gltf.json", fecha: { E: 49.5, D: 47.5 }, abre: .80, queixo: 1.413, falas: ["02-e-truco", "04-entao-e-truco", "06-e-seis", "09-nove-so", "11-entao-vem-e-doze"],
  extra,
  cabeca: { teto: -2, sobra: .3 },
  maos: { uv: "assets/maos/coringa.json", relevo: 1.25 },
  panos: { casaco: { cor: "assets/panos/coringa-casaco-cor.jpg", relevo: "assets/panos/coringa-casaco-relevo.jpg", metros: 1.546, forca: 1.1, fio: .75, trama: .34 } },          // algodão grosso
  ajuste: { queixoClaro: .8, lustro: [.30, .26, .18, .22, .28], tomMao: "vec3(1.0)", pano: /^casaco$/, olhos: { traco: [1, 1], cilios: [1, 0], comprido: .05, raio: .0095 } } };
