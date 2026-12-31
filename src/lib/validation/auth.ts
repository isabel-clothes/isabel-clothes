import { z } from "zod";

const email = z.string().trim().toLowerCase().email("Escribe un correo válido");
const password = z.string().min(8, "Mínimo 8 caracteres").max(72, "Máximo 72 caracteres");

export const signUpSchema = z.object({
  fullName: z.string().trim().min(2, "Escribe tu nombre completo").max(120),
  email,
  password,
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Escribe tu contraseña").max(72),
});

export const forgotSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password, confirm: z.string() })
  .refine((v) => v.password === v.confirm, {
    message: "Las contraseñas no coinciden",
    path: ["confirm"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;
