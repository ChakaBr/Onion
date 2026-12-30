![Onion, uma camada acima do jogo](recursos/onion-banner.png)

O Onion ajuda você a seguir uma build enquanto joga. Abra o inventário ou o baú e passe pelos itens com o controle: a resposta aparece sozinha em volta de cada um. **USA**, **GUARDA**, **ANUNCIA** (para outros jogadores, por orbes) ou **VENDE** (no vendedor da cidade, por ouro), com o motivo e o valor.

Ele só olha e informa. Não clica, não gasta ponto e não vende nada por você.

### [Baixar o Onion para Windows](https://github.com/ChakaBr/Onion/releases/latest/download/Onion-Instalador.exe)

![A resposta aparece em volta do item](recursos/exemplo-itens.jpg)

## O que ele faz no Path of Exile 2

- **Itens:** compara com o que você usa e decide pela sua build.
- **Comparação:** abriu dois, três ou mais quadros lado a lado, ele marca o melhor para a build e escreve o motivo em cada um. Vale para qualquer peça: anel, arma, bota, elmo, frasco.
- **O que buscar:** no item em uso, diz se ele ainda serve e o que procurar no próximo, com o valor certo para o seu nível.
- **Hora de trocar:** avisa na cidade quando uma peça ficou fraca.
- **Mercado de Trocas:** olha o item selecionado e diz COMPRE ou NÃO COMPRE, com o que você ganha e o que perde.
- **Habilidades:** ao selecionar uma, mostra as gemas da build em ordem, com destaque nas que já estão nela. Reconhece as gemas encaixadas pelo desenho e guarda o que você já passou por cima.
- **Escolher a gema:** ao gravar uma gema bruta, numera na tela o que liberar e o que subir de nível, na ordem da build.
- **Passivas:** diz as próximas bolinhas, em qual conjunto de armas e com qual atributo, de perto e na árvore inteira, com o zoom que você escolher. Em encaixe de joia, diz qual joia pôr.
- **Filtro de itens:** você escolhe arma, tipo de armadura, atributos, cor, tamanho e som, e ativa no jogo com um botão. Por padrão nada some do chão.
- **Vários personagens:** reconhece de quem é a tela pelo nome e usa a build certa.
- **Builds por link:** cole o link de um guia do Mobalytics, de um vídeo com guia na descrição, do pobb.in ou um código do Path of Building. Carrega todas as habilidades de todas as etapas do guia, cada uma com as gemas dela.
- **Outro computador:** salva build, gemas, equipamento, pontos, filtro e ajustes em um arquivo só, ou mantém os computadores iguais sozinho, com uma pasta sua da nuvem, como a do Google Drive. O que você faz em um aparece no outro.
- **Planejador do jogo:** envia a build para o planejador que já vem no Path of Exile 2.
- **Preços:** valor de orbes, gemas brutas e únicos, na moeda em que se anuncia, atualizado de hora em hora.

![Três anéis abertos: o melhor para a build e o motivo de cada um](recursos/exemplo-comparacao.jpg)

![As gemas da habilidade: verde já está nela, dourado falta](recursos/exemplo-habilidades.jpg)

![No Mercado de Trocas, a resposta é só do item selecionado](recursos/exemplo-mercado.jpg)

![O filtro: cada etiqueta com a sua cor, tamanho e som](recursos/exemplo-filtro.jpg)

Também dá para cadastrar **outros jogos** com itens: você diz quais atributos quer e ele compara.

![As próximas bolinhas em cima da árvore](recursos/exemplo-passivas.jpg)

## Como começar

1. Baixe e abra o instalador. Ele ainda não tem assinatura paga, então o Windows pode avisar: clique em **Mais informações** e em **Executar assim mesmo**.
2. No jogo, em Opções de vídeo, use o modo **Tela cheia em janela** (o nome pode mudar um pouco).
3. Passe uma vez pelo que você está usando, para o Onion ter com o que comparar.

Tudo funciona só com o controle:

| No controle | O que acontece |
| --- | --- |
| Abrir um menu e passar pelos itens, com o direcional ou o analógico | O item em que você parou é marcado |
| Apertar o analógico direito em cima do item (Inspecionar) | Todos os quadros abertos são marcados, com o melhor em destaque |
| Exibir (⧉) + Menu (≡) ao mesmo tempo | Abre o painel do Onion |
| B, dentro do painel | Volta ao jogo |

Prefere marcar só quando apertar? Troque em **Ajustes**, em **Quando ler a tela**. Também dá para usar F8 (olhar) e F9 (painel).

![O painel do Onion](recursos/painel.jpg)

## As regras do jogo

A [política da GGG](https://www.pathofexile.com/developer/docs) permite ler a tela uma vez por aperto manual. O Onion não lê o Path of Exile 2 em ciclo: com um menu aberto, cada toque seu no controle faz no máximo uma leitura. Durante a luta ele só olha se um menu abriu quando você usa o direcional, o clique do analógico direito ou os botões de menu.

A GGG não confirmou se um toque no controle conta como "aperto manual". Se preferir, use a opção **Só no botão**. O registro que o jogo escreve (`Client.txt`) é acompanhado para saber o seu nível.

A GGG não aprova programas de terceiros. O uso é por sua conta.

*This product isn't affiliated with or endorsed by Grinding Gear Games in any way.*

## Apoie o projeto

O Onion é grátis, sem anúncio e com tudo liberado. Quem mantém ele vivo é quem apoia: cada atualização do jogo muda gemas, itens e telas, e o Onion precisa mudar junto.

| R$ 5 | R$ 10 | R$ 25 | R$ 50 | R$ 100 |
| --- | --- | --- | --- | --- |
| Um café | Um café com pão de queijo | Uma noite de trabalho no Onion | Um empurrão em função nova | Apoio de verdade |

Pix para **SamurayChaka**, no valor que você quiser:

<img src="recursos/doacao-qr.png" width="240" alt="QR Code do Pix para SamurayChaka">

Chave aleatória: `6a529652-9c22-4cea-9279-e62e3a643392`

**Apoiou? Peça uma melhoria.** Escreva o pedido na mensagem do Pix ou abra um [pedido aqui](https://github.com/ChakaBr/Onion/issues/new). Os pedidos de quem apoia são lidos primeiro. Não poste comprovante, CPF nem telefone: a página é pública.

## Para quem programa

```
npm install && npx install-electron
npm run teste        # regras e leitor, com leituras gravadas em um Windows de verdade
npm run olho         # compila o leitor de tela (Windows, .NET SDK)
npm start
```

Cada jogo é uma pasta em `src/jogos`, com `jogo.js` (`info`, `lerTela`, `avaliar` e `comparar`) e as builds em `builds/`. A cada envio, o GitHub testa em um Windows de verdade e publica o instalador quando a versão do `package.json` muda.

Dados e licenças de terceiros: [AVISOS.md](AVISOS.md). Licença do Onion: [LICENCA.md](LICENCA.md).
