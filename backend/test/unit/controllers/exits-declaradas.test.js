const { expect } = require('chai');
const fs = require('fs');
const path = require('path');

/**
 * Os testes das actions chamam o `fn` direto, sem passar pelo Sails. Por
 * isso não percebem quando uma action lança uma saída (`throw 'notFound'`,
 * `throw { badRequest: ... }`) que não declarou em `exits`: no servidor, o
 * Sails troca a resposta esperada (404, 400...) por um erro 500.
 */
const PASTA_CONTROLLERS = path.join(__dirname, '../../../api/controllers');

function listarArquivos(pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((item) => {
    const caminho = path.join(pasta, item.name);
    if (item.isDirectory()) { return listarArquivos(caminho); }
    return item.name.endsWith('.js') ? [caminho] : [];
  });
}

function saidasLancadas(codigo) {
  const saidas = new Set();
  const padroes = [/throw\s*'(\w+)'/g, /throw\s*"(\w+)"/g, /throw\s*\{\s*(\w+)\s*:/g];
  padroes.forEach((padrao) => {
    let achado;
    while ((achado = padrao.exec(codigo)) !== null) {
      saidas.add(achado[1]);
    }
  });
  return [...saidas];
}

describe('actions: saídas lançadas estão declaradas em exits', function () {
  listarArquivos(PASTA_CONTROLLERS).forEach((arquivo) => {
    const nome = path.relative(PASTA_CONTROLLERS, arquivo).replace(/\\/g, '/');
    const saidas = saidasLancadas(fs.readFileSync(arquivo, 'utf8'));

    if (saidas.length === 0) { return; }

    it(`${nome} declara ${saidas.join(', ')}`, function () {
      const action = require(arquivo);
      saidas.forEach((saida) => {
        expect(action.exits, `${nome} lança '${saida}' sem declarar a saída`).to.have.property(saida);
      });
    });
  });
});
