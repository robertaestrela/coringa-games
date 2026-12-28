import cabelo from "./lucia-cabelo.js";
import olhos from "./lucia-olhos.js";
export default { nome: "Lúcia", refino: true, fios: "assets/pele/lucia-fios.json", iris: "assets/pele/lucia-iris.jpg", base: "assets/pele/lucia-", hoje: "assets/lucia-frente-hoje.gltf.json", claude: "assets/lucia-claude.gltf.json", fecha: { E: 45.5, D: 57.5 }, abre: .74, queixo: 1.350, falas: ["02-e-truco", "04-entao-e-truco", "06-e-seis", "09-nove-so", "11-entao-vem-e-doze"],
  extra: async (raiz, cx) => { const [c, o] = await Promise.all([cabelo(raiz, cx), olhos(raiz, cx)]); return { ...c, perto(sim) { c.perto(sim); o.perto(sim); } }; },
  cabeca: { teto: -2, sobra: .3 },   // queixo baixo: quem sobe para olhar o jogador são os olhos
  maos: { uv: "assets/maos/lucia.json", tipo: "assets/maos/fina-", relevo: 1.05, brilho: .24 },
  panos: { regata: { relevo: "assets/panos/lucia-regata-relevo.jpg", metros: .4, plano: [-.2, 1.32, .4], forca: 1.15, fio: .5, trama: .22, base: [.105, .020, .082] },
    lenco: { cor: "assets/panos/lucia-lenco-cor.jpg", relevo: "assets/panos/lucia-lenco-relevo.jpg", metros: [.56, .15], forca: 1.1, fio: .5, trama: .3 } },
  ajuste: { queixoClaro: 1, lustro: [1.15, .8, .25, .3, .3], tomMao: "vec3(1.0)", olhos: { traco: [.60, .55], cilios: [84, 26], comprido: 1.55 } },
  antes: { refino: false, cabeca: null, fios: null, iris: null, maos: null, panos: null, claude: "assets/lucia-antes.gltf.json" } };
