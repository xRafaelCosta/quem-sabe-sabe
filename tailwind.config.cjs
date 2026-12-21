/** Tailwind v3 de propósito: não usa @layer nativo nem @property, que navegadores
    antigos de TV (Fire TV) podem não entender. */
module.exports = {
  prefix: "tw-", // (propriedades arbitrárias como [margin:0] não levam prefixo) só vira CSS o que for escrito com tw-: palavras soltas do JS (flex, hidden...) não geram nada
  content: ["./site/**/*.html", "./site/js/**/*.js"],
  corePlugins: { preflight: false }, // o reset do jogo continua sendo o CSS atual
  theme: {
    extend: {
      colors: {
        fundo: "#1b0a3c", roxo: "#4b1d8f", ouro: "#ffd23f", rosa: "#ff3d7f",
        ciano: "#06b6d4", verde: "#22c55e", vermelho: "#ef4444",
      },
      fontFamily: {
        jogo: ['"Segoe UI"', "Roboto", '"Helvetica Neue"', "Arial", "sans-serif"],
        forte: ['"Arial Black"', '"Segoe UI Black"', "Roboto", "sans-serif"],
      },
    },
  },
};
