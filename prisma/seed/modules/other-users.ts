import { createCategoryTree } from "../factories/category.factory";
import { createCreditCard, createCreditCards } from "../factories/credit-card.factory";
import { createUser } from "../factories/user.factory";
import { createWallets } from "../factories/wallet.factory";
import { BRUNO, CARLA, DIEGO, EDUARDA } from "../keys";
import { DEFAULT_CATEGORY_TREE } from "../presets/categories.preset";
import { USERS } from "../presets/users.preset";
import type { SeedModule } from "../types";

export const otherUsersModule: SeedModule = {
  name: "other-users",
  profiles: ["dev", "demo"],
  async run(ctx) {
    const { prisma } = ctx;

    console.log("👥 Populando cenários de Bruno, Carla, Diego e Eduarda (com árvores de subcategorias)...");

    // ==========================================
    // Bruno
    // ==========================================
    const bruno = await createUser(prisma, ctx.passwordHash, USERS.bruno);
    const brunoCatTree = await createCategoryTree(prisma, bruno, DEFAULT_CATEGORY_TREE);
    const [brunoInter, brunoPicPay] = await createWallets(prisma, bruno, [
      { name: "Banco Inter", initialBalance: { amount: 320000, date: "2026-09-02T11:00:00Z" } },
      { name: "PicPay", initialBalance: { amount: 45000 } },
    ]);

    await createCreditCards(prisma, bruno, [
      {
        name: "Inter Mastercard Black",
        limit: 2000000,
        closingDay: 10,
        dueDay: 17,
        initialExpenses: [
          {
            description: "Aluguel Carro Localiza",
            amount: 450000,
            date: "2026-09-10T14:00:00Z",
            categoryId: brunoCatTree.sub.appsTransporte.id,
          },
        ],
      },
      {
        name: "Nubank Platinum Mastercard",
        limit: 1200000,
        closingDay: 25,
        dueDay: 2,
        initialExpenses: [
          {
            description: "Assinatura Spotify",
            amount: 3490,
            date: "2026-09-12T10:00:00Z",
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
      { name: "Conta Santander", initialBalance: { amount: 610000, date: "2026-09-12T16:20:00Z" } },
      { name: "C6 Bank", initialBalance: { amount: 125000, date: "2026-09-15T08:00:00Z" } },
      { name: "Dinheiro em Espécie" },
    ]);

    await createCreditCards(prisma, carla, [
      {
        name: "Santander SX Visa Gold",
        limit: 800000,
        closingDay: 15,
        dueDay: 22,
        initialExpenses: [
          {
            description: "Livros Livraria Cultura",
            amount: 150000,
            date: "2026-09-14T11:30:00Z",
            categoryId: carlaCatTree.sub.hobbies.id,
          },
        ],
      },
      {
        name: "C6 Mastercard Standard",
        limit: 500000,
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
      { name: "Conta Bradesco", initialBalance: { amount: 185000, date: "2026-09-18T13:45:00Z" } },
      { name: "Mercado Pago", initialBalance: { amount: 78000, date: "2026-09-20T19:00:00Z" } },
    ]);

    await createCreditCard(prisma, diego, {
      name: "Bradesco Like Visa",
      limit: 1500000,
      closingDay: 20,
      dueDay: 28,
      initialExpenses: [
        {
          description: "Ingressos Cinema & Show",
          amount: 380000,
          date: "2026-09-18T20:00:00Z",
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
      { name: "Conta Nubank", initialBalance: { amount: 95000, date: "2026-09-22T10:10:00Z" } },
      { name: "Caixa Econômica", initialBalance: { amount: 210000, date: "2026-09-25T15:00:00Z" } },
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
