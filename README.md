![Onion, uma camada acima do jogo](recursos/onion-banner.png)

O Onion ajuda você a seguir uma build enquanto joga. Pare em cima de um item, aperte um botão do controle e ele responde por cima do jogo: **USA**, **GUARDA**, **GUARDA PARA VENDER** ou **VENDE**, com o motivo e o valor em orbes.

Ele só olha e informa. Não clica, não gasta ponto e não vende nada por você.

### [Baixar o Onion para Windows](https://github.com/ChakaBr/Onion/releases/latest/download/Onion-Instalador.exe)

![A resposta aparece em volta do item](recursos/exemplo-itens.jpg)

## O que ele faz no Path of Exile 2

- **Itens:** compara com o que você usa e decide pela sua build.
- **Habilidades:** mostra quais gemas estão certas, quais trocar e o que falta.
- **Passivas:** diz as próximas bolinhas, em qual conjunto de armas e com qual atributo.
- **Filtro de itens:** cria e aplica o filtro da build. Por padrão nada some do chão.
- **Builds por link:** cole o link de um guia do Mobalytics, de um vídeo com guia na descrição, do pobb.in ou um código do Path of Building.
- **Planejador do jogo:** envia a build para o planejador que já vem no Path of Exile 2.
- **Preços:** valor de orbes, gemas brutas e únicos, atualizado a cada 2 horas.

Também dá para cadastrar **outros jogos** com itens: você diz quais atributos quer e ele compara.

![As próximas bolinhas em cima da árvore](recursos/exemplo-passivas.jpg)

## Como começar

1. Baixe e abra o instalador. Ele ainda não tem assinatura paga, então o Windows pode avisar: clique em **Mais informações** e em **Executar assim mesmo**.
2. No jogo, em Opções de vídeo, use o modo **Tela cheia em janela** (o nome pode mudar um pouco).
3. Escolha o botão. Com paletas (Elite Series 2), ligue uma delas à tecla **F8** no app Acessórios do Xbox. Sem paletas, escolha uma combinação em **Ajustes**.
4. Passe uma vez pelo que você está usando, para o Onion ter com o que comparar.

| Aperto | O que acontece |
| --- | --- |
| Toque no botão, ou F8 | Olha a tela uma vez e responde |
| Segurar o botão, ou F9 | Abre e fecha o painel |

![O painel do Onion](recursos/painel.jpg)

## As regras do jogo

A [política da GGG](https://www.pathofexile.com/developer/docs) permite ler a tela uma vez por aperto manual. Por isso o Onion não fica lendo o Path of Exile 2 o tempo todo. O registro que o jogo escreve (`Client.txt`) é acompanhado para saber o seu nível.

A GGG não aprova programas de terceiros. O uso é por sua conta.

*This product isn't affiliated with or endorsed by Grinding Gear Games in any way.*

## Apoie o projeto

O Onion é grátis. Se ele ajudou você, dá para doar qualquer valor por Pix para **SamurayChaka**.

<img src="recursos/doacao-qr.png" width="240" alt="QR Code do Pix para SamurayChaka">

Chave aleatória: `6a529652-9c22-4cea-9279-e62e3a643392`

## Para quem programa

```
npm install && npx install-electron
npm run teste        # regras e leitor, com leituras gravadas em um Windows de verdade
npm run olho         # compila o leitor de tela (Windows, .NET SDK)
npm start
```

Cada jogo é uma pasta em `src/jogos`, com `jogo.js` (`info`, `lerTela` e `avaliar`) e as builds em `builds/`. A cada envio, o GitHub testa em um Windows de verdade e publica o instalador quando a versão do `package.json` muda.

Dados e licenças de terceiros: [AVISOS.md](AVISOS.md). Licença do Onion: [LICENCA.md](LICENCA.md).
