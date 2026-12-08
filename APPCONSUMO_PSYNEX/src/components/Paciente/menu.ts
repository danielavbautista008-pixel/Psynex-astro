// Opciones del menú del paciente (las usan el menú de arriba y el menú vertical de Mi perfil)
export const menuPaciente = [
  // cambio: + icono (solo se ve en el menú vertical cuando está delgado)
  { label: "Inicio", href: "/Paciente/Inicio", icono: "bi-house" },
  { label: "Especialistas", href: "/Paciente/Especialistas", icono: "bi-person-heart" },
  { label: "Mis citas", href: "/Paciente/Citas", icono: "bi-calendar-check" },
  { label: "Chat", href: "/Paciente/Chat", icono: "bi-chat-dots" }, // cambio: vista nueva
  { label: "Registro diario", href: "/Paciente/Registro", icono: "bi-emoji-smile" }, // cambio: vista nueva
  { label: "Para ti", href: "/Paciente/ParaTi", icono: "bi-stars" },
  { label: "Paquetes", href: "/Paciente/Paquetes", icono: "bi-box-seam" },
  { label: "Pagos", href: "/Paciente/Pagos", icono: "bi-wallet2" },
];
