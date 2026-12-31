import { z } from "zod";

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Escribe tu nombre completo").max(120),
  email: z.string().trim().email("Correo no válido"),
  password: z.string().min(8, "Mínimo 8 caracteres").max(72),
});

export type SignUpInput = z.infer<typeof signUpSchema>;
