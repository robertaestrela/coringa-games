import extra from "./taina-extra.js";
export default { nome: "Tainá", refino: true, fios: "assets/pele/taina-fios.json", iris: "assets/pele/taina-iris.jpg", base: "assets/pele/taina-", claude: "assets/taina-claude.gltf.json", fecha: { E: 44.75, D: 46.25 }, abre: .8, queixo: 1.4355, falas: ["02-e-truco", "04-entao-e-truco", "06-e-seis", "09-nove-so", "11-entao-vem-e-doze"],
  extra,
  cabeca: { teto: -2, sobra: .3 },   // queixo baixo: quem sobe para olhar o jogador são os olhos
  maos: { uv: "assets/maos/taina.json", tipo: "assets/maos/fina-", relevo: 1.0, brilho: .24 },
  ajuste: { queixoClaro: 1, abre: "vec3(.20, .12, .075)", contorno: "vec3(.10, .05, .04)", lustro: [.5, .4, .22, .26, .3], tomMao: "vec3(1.0)", pano: /^(top|alca|m_calca_mat|m_pernas_mat)$/, olhos: { traco: [.60, .55], cilios: [88, 26], comprido: 1.5, raio: .0104 } } };
