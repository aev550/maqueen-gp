export type Q = { text: string; options: string[]; correct_index: number; explanation: string };
export type Template = { id: string; theme: 'autodromo'|'escalada'|'espaco'|'regata'; title: string; race_name: string; description: string; questions: Q[] };
const q = (text: string, options: string[], correct_index: number, explanation: string): Q => ({ text, options, correct_index, explanation });

export const TEMPLATES: Template[] = [
  { id:'maqueen-gp', theme:'autodromo', title:'Robótica Maqueen — Nível 1', race_name:'Maqueen GP', description:'Motores, sensores, LEDs e programação com micro:bit.', questions:[
    q('Qual é a função do sensor ultrassónico na frente do Maqueen?',['Medir a temperatura','Detetar a distância até obstáculos','Captar música','Emitir luz no escuro'],1,'O sensor ultrassónico calcula a distância até objetos.'),
    q('Que placa é encaixada no robô Maqueen para o controlar?',['Arduino Uno','Raspberry Pi 4','BBC micro:bit','ESP32'],2,'O Maqueen foi concebido para ser controlado pela placa BBC micro:bit.'),
    q('Quantos motores tem o Maqueen?',['1 motor central','2 motores (esquerdo e direito)','4 motores','Nenhum'],1,'Tem dois motores independentes.'),
    q('Que sensores por baixo do Maqueen permitem seguir uma linha preta?',['Sensores de infravermelhos','Sensor de toque','Bússola','Giroscópio'],0,'Os sensores de infravermelhos distinguem o chão da linha.'),
    q('Como se alimenta normalmente o Maqueen?',['Bateria de 12V','Pilhas AAA','Pilha de 9V','Só por cabo de rede'],1,'O suporte usa pilhas AAA.'),
    q('Para virar à direita, o que acontece aos motores?',['O motor esquerdo roda mais rápido','Os dois rodam à mesma velocidade','Os dois param','O motor direito roda mais rápido'],0,'Na tração diferencial, a roda esquerda mais rápida faz virar à direita.'),
    q('Quantos LEDs RGB tem o Maqueen na parte de baixo?',['2','4','8','Nenhum'],1,'O Maqueen tem quatro LEDs RGB programáveis.'),
    q('Que componente permite controlar o Maqueen com um comando de televisão?',['Recetor de infravermelhos','Microfone','Sensor de luz','Sensor de humidade'],0,'O recetor IR lê sinais de um comando à distância.'),
    q('Como pode o Maqueen fazer um som de buzina?',['Buzzer integrado','Sensor de linha','Motores','LEDs'],0,'O buzzer integrado toca sons e melodias.'),
    q('Que ambiente de programação por blocos é usado com o micro:bit?',['Microsoft MakeCode','Photoshop','AutoCAD','Excel'],0,'No MakeCode adiciona-se a extensão Maqueen.'),
  ]},
  { id:'escalada-matematica', theme:'escalada', title:'Escalada da Matemática', race_name:'Escalada ao Cume', description:'Tabuada, frações, áreas e perímetros.', questions:[
    q('Quanto é 7 × 8?',['54','56','64','48'],1,'7 × 8 = 56.'),q('Qual é o resultado de 144 ÷ 12?',['11','14','12','10'],2,'12 × 12 = 144.'),
    q('Quanto é metade de 3/4?',['3/8','1/2','3/2','6/4'],0,'3/4 ÷ 2 = 3/8.'),q('Perímetro de um quadrado com 5 cm de lado?',['10 cm','25 cm','20 cm','15 cm'],2,'4 × 5 = 20 cm.'),
    q('Soma dos ângulos internos de um triângulo?',['90°','180°','270°','360°'],1,'A soma é 180°.'),q('Qual destes números é primo?',['21','27','29','33'],2,'29 só é divisível por 1 e por si próprio.'),
    q('Quanto é 25% de 80?',['20','25','40','16'],0,'25% de 80 é 20.'),q('Área de um retângulo de 6 m por 4 m?',['20 m²','24 m²','10 m²','28 m²'],1,'6 × 4 = 24 m².'),
  ]},
  { id:'missao-espacial', theme:'espaco', title:'Missão Espacial', race_name:'Corrida à Lua', description:'Perguntas sobre o Sistema Solar e o espaço.', questions:[
    q('Qual é o planeta mais próximo do Sol?',['Vénus','Terra','Mercúrio','Marte'],2,'Mercúrio é o mais próximo do Sol.'),q('Qual é o maior planeta do Sistema Solar?',['Saturno','Júpiter','Neptuno','Terra'],1,'Júpiter é o maior planeta.'),
    q('Quanto demora a Terra a dar uma volta completa ao Sol?',['Um dia','Um mês','Um ano','Uma semana'],2,'A translação demora cerca de 365 dias.'),q('Como se chama o satélite natural da Terra?',['Lua','Fobos','Titã','Europa'],0,'A Lua é o satélite natural da Terra.'),
    q('Que planeta é conhecido como planeta vermelho?',['Júpiter','Marte','Vénus','Urano'],1,'Marte tem cor avermelhada devido ao óxido de ferro.'),q('O Sol é…',['Um planeta','Uma estrela','Um cometa','Uma galáxia'],1,'O Sol é uma estrela.'),
    q('Quem foi o primeiro ser humano a pisar a Lua?',['Yuri Gagarin','Buzz Aldrin','Neil Armstrong','Elon Musk'],2,'Neil Armstrong pisou a Lua em 1969.'),q('Que força nos mantém presos ao chão?',['Magnetismo','Gravidade','Atrito','Eletricidade'],1,'A gravidade atrai os corpos para a Terra.'),
  ]},
  { id:'regata-palavras', theme:'regata', title:'Regata das Palavras', race_name:'Regata de Português', description:'Gramática, ortografia e literatura portuguesa.', questions:[
    q('Qual é o plural de pão?',['Pãos','Pães','Pãoes','Pãis'],1,'O plural de pão é pães.'),q('Qual destas palavras é um verbo?',['Correr','Mesa','Bonito','Rapidamente'],0,'Correr indica uma ação.'),
    q('Qual é o antónimo de alegre?',['Feliz','Contente','Triste','Animado'],2,'Triste é o contrário de alegre.'),q('Quem escreveu Os Lusíadas?',['Fernando Pessoa','Luís de Camões','Eça de Queirós','José Saramago'],1,'Os Lusíadas foram escritos por Luís de Camões.'),
    q('Qual destas palavras está bem escrita?',['Excessão','Exceção','Esceção','Exeção'],1,'Escreve-se exceção.'),q('Na frase “O gato dorme”, qual é o sujeito?',['Dorme','O gato','O','Gato dorme'],1,'O sujeito é “O gato”.'),
    q('Qual é o feminino de cavalo?',['Cavala','Égua','Vaca','Cabra'],1,'O feminino de cavalo é égua.'),q('Quantas sílabas tem borboleta?',['3','4','5','2'],1,'Bor-bo-le-ta tem quatro sílabas.'),
  ]},
];
