/** Árvores de categorias em exatamente 2 níveis: categoria pai -> subcategorias folha. */

export interface CategoryAppearance {
  icon?: string | null;
  color?: string | null;
}

export interface CategoryGroup<TSubKey extends string = string> {
  name: string;
  appearance?: CategoryAppearance;
  subcategories: readonly {
    key: TSubKey;
    name: string;
    isArchived?: boolean;
    appearance?: CategoryAppearance;
  }[];
}

/** Árvore padrão dos contextos de outros usuários e grupos. */
export const DEFAULT_CATEGORY_TREE = [
  {
    name: "Renda & Entradas",
    appearance: { icon: "wallet", color: "emerald" },
    subcategories: [
      { key: "salario", name: "Salário CLT" },
      { key: "freelance", name: "Freelance & Projetos" },
      { key: "rendimentos", name: "Dividendos & Rendimentos" },
    ],
  },
  {
    name: "Moradia & Contas",
    appearance: { icon: "house", color: "sky" },
    subcategories: [
      { key: "aluguel", name: "Aluguel" },
      { key: "condominio", name: "Condomínio" },
      { key: "energiaAgua", name: "Energia & Água" },
      { key: "internet", name: "Internet & TV" },
    ],
  },
  {
    name: "Alimentação & Mercado",
    appearance: { icon: "utensils", color: "orange" },
    subcategories: [
      { key: "supermercado", name: "Supermercado & Feira" },
      { key: "restaurantes", name: "Restaurantes & Bares" },
      { key: "delivery", name: "Delivery & Cafés" },
    ],
  },
  {
    name: "Transporte & Combustível",
    appearance: { icon: "car", color: "amber" },
    subcategories: [
      { key: "combustivel", name: "Combustível" },
      { key: "appsTransporte", name: "Uber & Transporte Urbano" },
      { key: "pedagioEstacionamento", name: "Estacionamento & Pedágio" },
      { key: "impostosAuto", name: "IPVA & Seguro Auto" },
    ],
  },
  {
    name: "Lazer & Estilo de Vida",
    appearance: { icon: "party-popper", color: "violet" },
    subcategories: [
      { key: "showsEventos", name: "Shows, Cinema & Eventos" },
      { key: "viagens", name: "Hospedagem & Viagens" },
      { key: "hobbies", name: "Compras, Livros & Hobbies" },
    ],
  },
  {
    name: "Saúde & Bem-Estar",
    appearance: { icon: "heart-pulse", color: "rose" },
    subcategories: [
      { key: "farmacia", name: "Farmácia & Medicamentos" },
      { key: "planoSaude", name: "Plano de Saúde & Consultas" },
      { key: "academia", name: "Academia & Esportes" },
    ],
  },
  {
    name: "Assinaturas & Serviços",
    appearance: { icon: "tv", color: "indigo" },
    subcategories: [
      { key: "streaming", name: "Streaming de Vídeo & Música" },
      { key: "softwares", name: "Apps, Nuvem & Clubes" },
    ],
  },
] as const satisfies readonly CategoryGroup[];

export const ANA_CATEGORY_TREE = [
    {
      name: "Salário & Renda",
      appearance: { icon: "wallet", color: "emerald" },
      subcategories: [
        { key: "salarioClt", name: "Salário Mensal CLT" },
        { key: "freelance", name: "Freelance & Consultoria" },
        { key: "dividendosRendimentos", name: "Dividendos & Rendimentos" },
        { key: "restituicaoReembolsos", name: "Restituições & Reembolsos" },
      ],
    },
    {
      name: "Alimentação & Mercado",
      appearance: { icon: "utensils", color: "orange" },
      subcategories: [
        { key: "supermercado", name: "Supermercado & Feira" },
        { key: "restaurantes", name: "Restaurantes & Bistrôs" },
        { key: "deliveryPadaria", name: "Delivery, Padaria & Cafés" },
      ],
    },
    {
      name: "Moradia & Contas",
      appearance: { icon: "house", color: "sky" },
      subcategories: [
        { key: "aluguel", name: "Aluguel & Encargos" },
        { key: "condominio", name: "Condomínio Residencial" },
        { key: "energiaGas", name: "Energia Elétrica & Gás" },
        { key: "aguaSaneamento", name: "Água & Saneamento" },
      ],
    },
    {
      name: "Transporte & Combustível",
      appearance: { icon: "car", color: "amber" },
      subcategories: [
        { key: "combustivel", name: "Combustível & Abastecimento" },
        { key: "uberTransporte", name: "Uber & Transporte Urbano" },
        { key: "estacionamentoPedagio", name: "Estacionamento & Pedágio" },
        { key: "ipvaSeguroAuto", name: "IPVA, Seguro & Licenciamento" },
      ],
    },
    {
      name: "Lazer & Estilo de Vida",
      appearance: { icon: "party-popper", color: "violet" },
      subcategories: [
        { key: "cinemaShows", name: "Cinema, Shows & Eventos" },
        { key: "viagensPassagens", name: "Viagens & Passagens" },
        { key: "comprasHobbies", name: "Compras, Livros & Eletrônicos" },
        // Caso de Borda: Subcategoria arquivada com histórico passado
        { key: "jogosArquivada", name: "Jogos & Steam (Arquivada)", isArchived: true },
      ],
    },
    {
      name: "Saúde & Farmácia",
      appearance: { icon: "heart-pulse", color: "rose" },
      subcategories: [
        { key: "planoSaude", name: "Plano de Saúde" },
        { key: "farmacia", name: "Farmácia & Medicamentos" },
        { key: "academiaFitness", name: "Academia & Personal" },
      ],
    },
    {
      name: "Assinaturas & Serviços",
      appearance: { icon: "tv", color: "indigo" },
      subcategories: [
        { key: "internetFibra", name: "Internet Fibra & Telefonia" },
        { key: "streamingApps", name: "Streaming & Apple Services" },
        { key: "clubesAssinatura", name: "Clubes de Assinatura" },
      ],
    },
    {
      // Fallback 1: Categoria Pai e Subcategorias SEM appearance cadastrada (icon null, color null)
      name: "Pets & Veterinário",
      subcategories: [
        { key: "racaoPetshop", name: "Ração & Pet Shop", appearance: undefined },
        { key: "veterinarioVacinas", name: "Consultas Veterinárias & Vacinas", appearance: undefined },
      ],
    },
    {
      // Fallback 2: Categoria COM ícone inexistente no Lucide para exercitar fallback visual na UI
      name: "Educação & Cursos",
      appearance: { icon: "icone-que-nao-existe", color: "teal" },
      subcategories: [
        {
          key: "cursosIdiomas",
          name: "Cursos Online & Idiomas",
          appearance: { icon: "icone-que-nao-existe", color: "teal" },
        },
        {
          key: "livrosTecnicos",
          name: "Livros Técnicos & Certificações",
          appearance: { icon: "icone-que-nao-existe", color: "teal" },
        },
      ],
    },
] as const satisfies readonly CategoryGroup[];
