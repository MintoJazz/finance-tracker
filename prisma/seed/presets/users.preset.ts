export interface UserPreset {
  name: string;
  email: string;
  birthDate: string;
  phone: string;
  defaultContextName: string;
}

export const USERS = {
  ana: {
    name: "Ana Souza",
    email: "ana@teste.com",
    birthDate: "1994-03-12",
    phone: "53991110001",
    defaultContextName: "Finanças da Ana",
  },
  bruno: {
    name: "Bruno Lima",
    email: "bruno@teste.com",
    birthDate: "1990-07-25",
    phone: "53991110002",
    defaultContextName: "Finanças do Bruno",
  },
  carla: {
    name: "Carla Mendes",
    email: "carla@teste.com",
    birthDate: "1988-11-02",
    phone: "53991110003",
    defaultContextName: "Finanças da Carla",
  },
  diego: {
    name: "Diego Ferreira",
    email: "diego@teste.com",
    birthDate: "1997-01-30",
    phone: "53991110004",
    defaultContextName: "Finanças do Diego",
  },
  eduarda: {
    name: "Eduarda Costa",
    email: "eduarda@teste.com",
    birthDate: "2000-09-18",
    phone: "53991110005",
    defaultContextName: "Finanças da Eduarda",
  },
} as const satisfies Record<string, UserPreset>;
