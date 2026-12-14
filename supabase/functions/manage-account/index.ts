import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

function envKey(name: string, pluralName?: string) {
  const direct = Deno.env.get(name);
  if (direct) return direct;
  if (pluralName) {
    try { return JSON.parse(Deno.env.get(pluralName) ?? '{}').default as string | undefined; } catch { /* use fallback below */ }
  }
  return '';
}

const url = Deno.env.get('SUPABASE_URL') ?? '';
const anonKey = envKey('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS');
const serviceKey = envKey('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS');
const adminClient = createClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
const emailFor = (role: 'admin'|'student', id: string) =>
  `${role === 'admin' ? 'admin' : 'aluno'}-${id.trim().toLowerCase()}@maqueen.invalid`;
const isValidId = (s: string, max: number) => s.length <= max && /^[a-zA-Z0-9._-]+$/.test(s);

const starterQuestions = [
  { id: crypto.randomUUID(), text: 'Qual é a função do sensor ultrassónico na frente do Maqueen?', options: ['Medir a temperatura','Detetar a distância até obstáculos','Captar música','Emitir luz no escuro'], correct_index: 1, explanation: 'O sensor ultrassónico calcula a distância até objetos.' },
  { id: crypto.randomUUID(), text: 'Que placa é encaixada no robô Maqueen para o controlar?', options: ['Arduino Uno','Raspberry Pi 4','BBC micro:bit','ESP32'], correct_index: 2, explanation: 'O Maqueen foi concebido para ser controlado pela placa BBC micro:bit.' },
  { id: crypto.randomUUID(), text: 'Quantos motores tem o Maqueen?', options: ['1 motor central','2 motores independentes','4 motores','Nenhum'], correct_index: 1, explanation: 'Tem dois motores independentes que permitem avançar e virar.' },
  { id: crypto.randomUUID(), text: 'Que sensores por baixo do Maqueen permitem seguir uma linha preta?', options: ['Sensores de infravermelhos','Sensor de toque','Bússola','Giroscópio'], correct_index: 0, explanation: 'Os sensores de infravermelhos distinguem a linha do chão.' },
  { id: crypto.randomUUID(), text: 'Como se alimenta normalmente o Maqueen?', options: ['Bateria de 12V','Pilhas AAA','Pilha de 9V','Só por cabo de rede'], correct_index: 1, explanation: 'O suporte usa pilhas AAA.' },
  { id: crypto.randomUUID(), text: 'Para virar à direita, o que acontece aos motores?', options: ['O motor esquerdo roda mais rápido','Os dois rodam à mesma velocidade','Os dois param','O motor direito roda mais rápido'], correct_index: 0, explanation: 'A roda esquerda mais rápida faz o robô virar à direita.' },
  { id: crypto.randomUUID(), text: 'Quantos LEDs RGB tem o Maqueen na parte de baixo?', options: ['2','4','8','Nenhum'], correct_index: 1, explanation: 'O Maqueen tem quatro LEDs RGB programáveis.' },
  { id: crypto.randomUUID(), text: 'Que componente permite controlar o Maqueen com um comando de televisão?', options: ['Recetor de infravermelhos','Microfone','Sensor de luz','Sensor de humidade'], correct_index: 0, explanation: 'O recetor IR lê sinais de um comando à distância.' },
  { id: crypto.randomUUID(), text: 'Como pode o Maqueen fazer um som de buzina?', options: ['Buzzer integrado','Sensor de linha','Motores','LEDs'], correct_index: 0, explanation: 'O buzzer integrado toca sons e melodias.' },
  { id: crypto.randomUUID(), text: 'Que ambiente de programação por blocos é usado com o micro:bit?', options: ['Microsoft MakeCode','Photoshop','AutoCAD','Excel'], correct_index: 0, explanation: 'No MakeCode adiciona-se a extensão Maqueen.' },
];

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Método não permitido.' }, 405);
  if (!url || !anonKey || !serviceKey) return json({ error: 'Configuração incompleta da função Supabase.' }, 500);

  try {
    const body = await req.json();
    const action = String(body.action ?? '');

    if (action === 'register_admin') {
      const username = String(body.username ?? '').trim().toLowerCase();
      const name = String(body.name ?? '').trim();
      const projectName = String(body.project_name ?? '').trim();
      const password = String(body.password ?? '');
      const bootstrap = String(body.bootstrap_code ?? '');
      if (!isValidId(username, 40) || username.length < 3) return json({ error: 'O utilizador deve ter 3 a 40 caracteres: letras, números, ponto, hífen ou underscore.' }, 400);
      if (!name || name.length > 60 || !projectName || projectName.length > 80 || password.length < 10 || password.length > 100) {
        return json({ error: 'Preenche nome e projeto; a palavra-passe deve ter pelo menos 10 caracteres.' }, 400);
      }
      const expected = Deno.env.get('BOOTSTRAP_CODE') ?? '';
      if (!expected || bootstrap !== expected) return json({ error: 'Código de instalação incorreto.' }, 403);
      const { count, error: countError } = await adminClient.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'admin');
      if (countError) throw countError;
      if ((count ?? 0) > 0) return json({ error: 'A instalação inicial já foi concluída. Pede a um administrador para criar a tua conta.' }, 409);

      const { data: created, error: userError } = await adminClient.auth.admin.createUser({
        email: emailFor('admin', username), password, email_confirm: true,
      });
      if (userError || !created.user) throw userError ?? new Error('Não foi possível criar o utilizador.');
      const { data: project, error: projectError } = await adminClient.from('projects')
        .insert({ name: projectName, owner_admin_id: created.user.id }).select('id').single();
      if (projectError) {
        await adminClient.auth.admin.deleteUser(created.user.id);
        throw projectError;
      }
      const { error: profileError } = await adminClient.from('profiles').insert({
        id: created.user.id, role: 'admin', project_id: project.id, username, name, is_super: true,
      });
      if (profileError) {
        await adminClient.from('projects').delete().eq('id', project.id);
        await adminClient.auth.admin.deleteUser(created.user.id);
        throw profileError;
      }
      const { error: quizError } = await adminClient.from('quizzes').insert({
        project_id: project.id, owner_admin_id: created.user.id, title: 'Robótica Maqueen — Nível 1',
        description: 'Motores, sensores, LEDs e programação com micro:bit.', race_name: 'Maqueen GP', theme: 'autodromo', questions: starterQuestions,
      });
      if (quizError) console.error('Starter quiz could not be inserted:', quizError.message);
      return json({ ok: true, username });
    }

    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '');
    if (!token) return json({ error: 'Inicia sessão primeiro.' }, 401);
    const publicClient = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: authData, error: authError } = await publicClient.auth.getUser(token);
    if (authError || !authData.user) return json({ error: 'Sessão inválida.' }, 401);
    const callerId = authData.user.id;
    const { data: caller, error: callerError } = await adminClient.from('profiles').select('*').eq('id', callerId).single();
    if (callerError || !caller || caller.role !== 'admin') return json({ error: 'Só um administrador pode gerir contas.' }, 403);

    if (action === 'create_admin' || action === 'create_student') {
      const role = action === 'create_admin' ? 'admin' : 'student';
      const identifier = String(role === 'admin' ? body.username ?? '' : body.number ?? '').trim().toLowerCase();
      const name = String(body.name ?? '').trim();
      const password = String(body.password ?? '');
      const max = role === 'admin' ? 40 : 20;
      if (!isValidId(identifier, max) || (role === 'admin' && identifier.length < 3)) return json({ error: 'Identificador inválido. Usa apenas letras, números, ponto, hífen ou underscore.' }, 400);
      if (!name || name.length > 60 || password.length < 10 || password.length > 100) return json({ error: 'O nome é obrigatório e a palavra-passe deve ter pelo menos 10 caracteres.' }, 400);
      const { data: created, error: userError } = await adminClient.auth.admin.createUser({ email: emailFor(role, identifier), password, email_confirm: true });
      if (userError || !created.user) throw userError ?? new Error('Não foi possível criar a conta.');
      const userId = created.user.id;
      const profile = { id: userId, role, project_id: caller.project_id, username: role === 'admin' ? identifier : null,
        student_number: role === 'student' ? identifier : null, name, is_super: false };
      const { error: profileError } = await adminClient.from('profiles').insert(profile);
      if (profileError) { await adminClient.auth.admin.deleteUser(userId); throw profileError; }
      if (role === 'student') {
        const { error: studentError } = await adminClient.from('students').insert({
          id: userId, project_id: caller.project_id, owner_admin_id: callerId, number: identifier, name, share: 'private',
        });
        if (studentError) { await adminClient.auth.admin.deleteUser(userId); throw studentError; }
      }
      return json({ ok: true, id: userId });
    }

    if (action === 'delete_account') {
      const id = String(body.id ?? '');
      if (!id || id === callerId) return json({ error: 'Não podes eliminar a tua própria conta.' }, 400);
      const { data: target, error: targetError } = await adminClient.from('profiles').select('*').eq('id', id).single();
      if (targetError || !target) return json({ error: 'Conta não encontrada.' }, 404);
      if (target.project_id !== caller.project_id && !caller.is_super) return json({ error: 'Sem permissão para esta conta.' }, 403);
      if (target.is_super) return json({ error: 'A conta principal não pode ser eliminada por aqui.' }, 400);
      const { error } = await adminClient.auth.admin.deleteUser(id);
      if (error) throw error;
      return json({ ok: true });
    }

    if (action === 'delete_project') {
      if (!caller.is_super) return json({ error: 'Apenas a conta principal pode eliminar projetos.' }, 403);
      const projectId = String(body.project_id ?? '');
      if (!projectId || projectId === caller.project_id) return json({ error: 'Não podes eliminar o teu próprio projeto.' }, 400);
      const { data: members, error: membersError } = await adminClient.from('profiles').select('id').eq('project_id', projectId);
      if (membersError) throw membersError;
      for (const member of members ?? []) await adminClient.auth.admin.deleteUser(member.id);
      const { error } = await adminClient.from('projects').delete().eq('id', projectId);
      if (error) throw error;
      return json({ ok: true });
    }

    return json({ error: 'Ação desconhecida.' }, 400);
  } catch (error) {
    console.error(error);
    return json({ error: error instanceof Error ? error.message : 'Erro interno.' }, 400);
  }
});
