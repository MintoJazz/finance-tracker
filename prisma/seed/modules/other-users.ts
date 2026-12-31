import { createCategoryTree } from "../factories/category.factory";
import { createCreditCard, createCreditCards } from "../factories/credit-card.factory";
import { createUser } from "../factories/user.factory";
import { createWallets } from "../factories/wallet.factory";
import { BRUNO, CARLA, DIEGO, EDUARDA } from "../keys";
import { DEFAULT_CATEGORY_TREE } from "../presets/categories.preset";
import { USERS } from "../presets/users.preset";
import type { SeedModule } from "../types";
import { at } from "../utils/timeline";

export const otherUsersModule: SeedModule = {
  name: "other-users",
  profiles: ["dev", "demo"],
  async run(ctx) {
    const { prisma } = ctx;
    const { timeline } = ctx;
    const { inMonth } = timeline;
    /** Instante num dia do mês atual + `offset` meses. */
    const on = (offset: number, dayOfMonth: number, time: string) =>
      at(inMonth(offset, dayOfMonth), time);

    console.log("👥 Populando cenários de Bruno, Carla, Diego e Eduarda (com árvores de subcategorias)...");

    // ==========================================
    // Bruno
    // ==========================================
    const bruno = await createUser(prisma, ctx.passwordHash, USERS.bruno);
    const brunoCatTree = await createCategoryTree(prisma, bruno, DEFAULT_CATEGORY_TREE);
    const [brunoInter, brunoPicPay] = await createWallets(prisma, bruno, [
      { name: "Banco Inter", initialBalance: { amount: 320000, date: on(-1, 2, "11:00") } },
      { name: "PicPay", initialBalance: { amount: 45000 } },
    ]);

    await createCreditCards(prisma, bruno, [
      {
        name: "Inter Mastercard Black",
        limit: 2000000,
        startsAt: inMonth(-9, 1),
        closingDay: 10,
        dueDay: 17,
        initialExpenses: [
          {
            description: "Aluguel Carro Localiza",
            amount: 450000,
            date: on(-1, 10, "14:00"),
            categoryId: brunoCatTree.sub.appsTransporte.id,
          },
        ],
      },
      {
        name: "Nubank Platinum Mastercard",
        limit: 1200000,
        startsAt: inMonth(-9, 1),
        closingDay: 25,
        dueDay: 2,
        initialExpenses: [
          {
            description: "Assinatura Spotify",
            amount: 3490,
            date: on(-1, 12, "10:00"),
            categoryId: brunoCatTree.sub.streaming.id,
          },
        ],
      },
    ]);

    // ==========================================
    // Carla
    // ==========================================
    const carla = await createUser(prisma, ctx.passwordHash, USERS.carla);
    const carlaCatTree = await createCategoryTree(prisma, carla, DEFAULT_CATEGORY_TREE);
    const [carlaSantander, carlaC6, carlaDinheiro] = await createWallets(prisma, carla, [
      { name: "Conta Santander", initialBalance: { amount: 610000, date: on(-1, 12, "16:20") } },
      { name: "C6 Bank", initialBalance: { amount: 125000, date: on(-1, 15, "08:00") } },
      { name: "Dinheiro em Espécie" },
    ]);

    await createCreditCards(prisma, carla, [
      {
        name: "Santander SX Visa Gold",
        limit: 800000,
        startsAt: inMonth(-9, 1),
        closingDay: 15,
        dueDay: 22,
        initialExpenses: [
          {
            description: "Livros Livraria Cultura",
            amount: 150000,
            date: on(-1, 14, "11:30"),
            categoryId: carlaCatTree.sub.hobbies.id,
          },
        ],
      },
      {
        name: "C6 Mastercard Standard",
        limit: 500000,
        startsAt: inMonth(-9, 1),
        closingDay: 5,
        dueDay: 12,
      },
    ]);

    // ==========================================
    // Diego
    // ==========================================
    const diego = await createUser(prisma, ctx.passwordHash, USERS.diego);
    const diegoCatTree = await createCategoryTree(prisma, diego, DEFAULT_CATEGORY_TREE);
    const [diegoBradesco, diegoMercadoPago] = await createWallets(prisma, diego, [
      { name: "Conta Bradesco", initialBalance: { amount: 185000, date: on(-1, 18, "13:45") } },
      { name: "Mercado Pago", initialBalance: { amount: 78000, date: on(-1, 20, "19:00") } },
    ]);

    await createCreditCard(prisma, diego, {
      name: "Bradesco Like Visa",
      limit: 1500000,
      startsAt: inMonth(-9, 1),
      closingDay: 20,
      dueDay: 28,
      initialExpenses: [
        {
          description: "Ingressos Cinema & Show",
          amount: 380000,
          date: on(-1, 18, "20:00"),
          categoryId: diegoCatTree.sub.showsEventos.id,
        },
      ],
    });

    // ==========================================
    // Eduarda
    // ==========================================
    const eduarda = await createUser(prisma, ctx.passwordHash, USERS.eduarda);
    const eduardaCatTree = await createCategoryTree(prisma, eduarda, DEFAULT_CATEGORY_TREE);
    const [eduardaNubank, eduardaCaixa] = await createWallets(prisma, eduarda, [
      { name: "Conta Nubank", initialBalance: { amount: 95000, date: on(-1, 22, "10:10") } },
      { name: "Caixa Econômica", initialBalance: { amount: 210000, date: on(-1, 25, "15:00") } },
    ]);

    ctx.set(BRUNO, {
      space: bruno,
      wallets: { inter: brunoInter, picPay: brunoPicPay },
      categories: brunoCatTree,
    });
    ctx.set(CARLA, {
      space: carla,
      wallets: { santander: carlaSantander, c6: carlaC6, dinheiro: carlaDinheiro },
      categories: carlaCatTree,
    });
    ctx.set(DIEGO, {
      space: diego,
      wallets: { bradesco: diegoBradesco, mercadoPago: diegoMercadoPago },
      categories: diegoCatTree,
    });
    ctx.set(EDUARDA, {
      space: eduarda,
      wallets: { nubank: eduardaNubank, caixa: eduardaCaixa },
      categories: eduardaCatTree,
    });
  },
};
