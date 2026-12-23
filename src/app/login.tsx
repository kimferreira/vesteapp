import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../components/ui/AppText';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { LoginArtwork } from '../components/LoginArtwork';
import { useAuth } from '../context/AuthContext';
import { fonteImagem } from '../lib/imagem';
import { supabase } from '../lib/supabase';
import { colors, radius, spacing } from '../theme/tokens';

const logo = require('../../assets/icon.png');

export default function LoginScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { entrar, cadastrar } = useAuth();

  const [modo, setModo] = useState<'entrar' | 'cadastrar'>('entrar');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [mensagem, setMensagem] = useState<string | null>(null);

  const largo = width >= 860 && height >= 580;
  const editorialCompacto = height < 760;

  async function enviar() {
    setErro(null);
    setMensagem(null);
    if (!email.trim() || !senha) {
      setErro('Informe seu e-mail e senha.');
      return;
    }
    if (modo === 'cadastrar' && senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    setCarregando(true);
    try {
      if (modo === 'entrar') {
        await entrar(email, senha);
      } else {
        const res = await cadastrar(email, senha, nome);
        if (res.confirmarEmail) {
          setMensagem('Conta criada! Confirme seu e-mail para entrar.');
        }
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível concluir. Tente de novo.');
    } finally {
      setCarregando(false);
    }
  }

  async function redefinirSenha() {
    if (!email.trim()) {
      setErro('Digite seu e-mail acima para receber o link de redefinição.');
      return;
    }
    if (!supabase) return;
    setErro(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
    setErro(error ? error.message : 'Enviamos um link de redefinição para o seu e-mail.');
  }

  const formulario = (
    <Formulario
      modo={modo}
      setModo={(m) => { setModo(m); setErro(null); setMensagem(null); }}
      nome={nome} setNome={setNome}
      email={email} setEmail={setEmail}
      senha={senha} setSenha={setSenha}
      mostrarSenha={mostrarSenha} setMostrarSenha={setMostrarSenha}
      carregando={carregando}
      erro={erro}
      mensagem={mensagem}
      enviar={enviar}
      redefinirSenha={redefinirSenha}
    />
  );

  if (largo) {
    return (
      <View style={styles.split}>
        <View style={styles.painelEditorial}>
          <View style={[styles.marcaSplit, { paddingTop: Math.max(insets.top, 28) + 12 }]}>
            <Image source={fonteImagem(logo)} style={styles.logo} contentFit="contain" />
            <AppText variant="title" color={colors.white}>Veste</AppText>
          </View>
          <View style={styles.blocoEditorial}>
            <LoginArtwork large={!editorialCompacto} />
            <AppText variant="display" color={colors.white} style={[styles.tituloSplit, editorialCompacto && styles.tituloSplitCompacto]}>
              Seu guarda-roupas, em você.
            </AppText>
            <AppText variant="body" color={colors.rose} style={styles.subtituloSplit}>
              Fotografe suas peças, prove looks na sua própria foto e descubra combinações com o que já tem.
            </AppText>
          </View>
          <AppText variant="caption" color={colors.rose}>Guarda-roupas virtual</AppText>
        </View>
        <KeyboardAvoidingView style={styles.colunaForm} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.scrollSplit} keyboardShouldPersistTaps="handled">
            {formulario}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) + 24 }} keyboardShouldPersistTaps="handled">
          <View style={[styles.topeMobile, { paddingTop: Math.max(insets.top, 12) + 10 }]}>
            <View style={styles.marcaMobile}>
              <Image source={fonteImagem(logo)} style={styles.logoPequeno} contentFit="contain" />
              <AppText variant="subtitle" color={colors.white}>Veste</AppText>
            </View>
            <View style={styles.heroMobile}>
              <View style={styles.heroTexto}>
                <AppText variant="display" color={colors.white} style={styles.tituloMobile}>
                  Seu guarda-roupas, em você.
                </AppText>
                <AppText variant="caption" color={colors.rose} style={{ marginTop: 8 }}>
                  Fotografe, monte e use o que já tem.
                </AppText>
              </View>
              <LoginArtwork />
            </View>
          </View>

          <View style={styles.formMobile}>{formulario}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

type FormProps = {
  modo: 'entrar' | 'cadastrar';
  setModo: (m: 'entrar' | 'cadastrar') => void;
  nome: string;
  setNome: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  senha: string;
  setSenha: (v: string) => void;
  mostrarSenha: boolean;
  setMostrarSenha: (v: boolean) => void;
  carregando: boolean;
  erro: string | null;
  mensagem: string | null;
  enviar: () => void;
  redefinirSenha: () => void;
};

function Formulario(p: FormProps) {
  return (
    <View style={styles.form}>
      <AppText variant="title" style={{ fontSize: 25, lineHeight: 31, letterSpacing: -0.6 }}>
        {p.modo === 'entrar' ? 'Bem-vinda de volta' : 'Crie sua conta'}
      </AppText>
      <AppText variant="body" color={colors.muted} style={{ marginTop: 6 }}>
        {p.modo === 'entrar'
          ? 'Entre para acessar suas peças e looks salvos.'
          : 'Seu guarda-roupas começa em um minuto.'}
      </AppText>

      <View style={styles.segmentado}>
        <Pressable
          onPress={() => p.setModo('entrar')}
          style={[styles.segmento, p.modo === 'entrar' && styles.segmentoAtivo]}
        >
          <AppText variant="body" weight="semibold" color={p.modo === 'entrar' ? colors.white : colors.muted}>
            Entrar
          </AppText>
        </Pressable>
        <Pressable
          onPress={() => p.setModo('cadastrar')}
          style={[styles.segmento, p.modo === 'cadastrar' && styles.segmentoAtivo]}
        >
          <AppText variant="body" weight="semibold" color={p.modo === 'cadastrar' ? colors.white : colors.muted}>
            Criar conta
          </AppText>
        </Pressable>
      </View>

      {p.modo === 'cadastrar' ? (
        <Input
          label="Seu nome"
          placeholder="Como podemos te chamar?"
          value={p.nome}
          onChangeText={p.setNome}
          autoCapitalize="words"
          containerStyle={{ marginTop: 22 }}
        />
      ) : null}

      <Input
        label="E-mail"
        placeholder="voce@email.com"
        value={p.email}
        onChangeText={p.setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        containerStyle={{ marginTop: 14 }}
      />

      <Input
        label="Senha"
        placeholder="••••••••"
        value={p.senha}
        onChangeText={p.setSenha}
        secureTextEntry={!p.mostrarSenha}
        autoCapitalize="none"
        autoComplete={p.modo === 'entrar' ? 'password' : 'new-password'}
        containerStyle={{ marginTop: 14 }}
        trailing={
          <Pressable onPress={() => p.setMostrarSenha(!p.mostrarSenha)} hitSlop={12} style={styles.olho}>
            <Ionicons
              name={p.mostrarSenha ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.muted}
            />
          </Pressable>
        }
      />

      {p.erro ? (
        <View style={styles.feedbackErro} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={17} color={colors.warning} />
          <AppText variant="caption" color={colors.ink} style={{ flex: 1 }}>{p.erro}</AppText>
        </View>
      ) : null}
      {p.mensagem ? (
        <View style={styles.feedbackOk} accessibilityRole="alert">
          <Ionicons name="checkmark-circle" size={17} color={colors.success} />
          <AppText variant="caption" color={colors.ink} style={{ flex: 1 }}>{p.mensagem}</AppText>
        </View>
      ) : null}

      <Button
        label={p.modo === 'entrar' ? 'Entrar' : 'Criar minha conta'}
        onPress={p.enviar}
        loading={p.carregando}
        fullWidth
        size="lg"
        style={{ marginTop: 24, minHeight: 54 }}
      />

      {p.modo === 'entrar' ? (
        <Pressable onPress={p.redefinirSenha} hitSlop={10} style={styles.link}>
          <AppText variant="caption" weight="semibold" color={colors.plum}>
            Esqueceu a senha?
          </AppText>
        </Pressable>
      ) : null}

      <View style={styles.nota}>
        <Ionicons name="lock-closed-outline" size={14} color={colors.muted} />
        <AppText variant="caption" color={colors.muted} style={{ flex: 1 }}>
          Peças, looks e fotos ficam salvos na sua conta.
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  // Layout mobile
  topeMobile: {
    backgroundColor: colors.plum,
    borderBottomLeftRadius: radius.xl,
    borderBottomRightRadius: radius.xl,
    paddingHorizontal: spacing.xl,
    paddingBottom: 24,
  },
  marcaMobile: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  logoPequeno: { width: 32, height: 32, borderRadius: 9 },
  heroMobile: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginTop: 24, gap: 8,
  },
  heroTexto: { flex: 1, paddingRight: 4 },
  tituloMobile: { fontSize: 27, lineHeight: 33, letterSpacing: -0.7 },
  formMobile: {
    paddingHorizontal: spacing.xl,
    paddingTop: 28,
    alignSelf: 'center',
    width: '100%',
    maxWidth: 460,
  },
  // Layout wide (web / tablet)
  split: { flex: 1, flexDirection: 'row', backgroundColor: colors.background },
  painelEditorial: {
    width: '45%',
    maxWidth: 560,
    backgroundColor: colors.plum,
    justifyContent: 'space-between',
    paddingHorizontal: 52,
    paddingBottom: 40,
  },
  marcaSplit: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  logo: { width: 44, height: 44, borderRadius: 13 },
  blocoEditorial: { alignItems: 'flex-start', gap: 18 },
  tituloSplit: { fontSize: 40, lineHeight: 46, letterSpacing: -1.2, maxWidth: 400 },
  tituloSplitCompacto: { fontSize: 32, lineHeight: 38, letterSpacing: -0.9 },
  subtituloSplit: { maxWidth: 370, lineHeight: 23 },
  colunaForm: { flex: 1, justifyContent: 'center' },
  scrollSplit: {
    flexGrow: 1, justifyContent: 'center',
    paddingVertical: 40, paddingHorizontal: 40,
    alignItems: 'center',
  },
  // Formulário compartilhado
  form: { width: '100%', maxWidth: 410 },
  segmentado: {
    flexDirection: 'row', backgroundColor: colors.surfaceSoft,
    borderRadius: radius.md, padding: 4, marginTop: 22,
  },
  segmento: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: radius.sm },
  segmentoAtivo: { backgroundColor: colors.plum },
  olho: { paddingHorizontal: 6 },
  feedbackErro: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#FFF3E8', borderRadius: radius.md,
    padding: 12, marginTop: 14,
  },
  feedbackOk: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 8,
    backgroundColor: '#EDF5EE', borderRadius: radius.md,
    padding: 12, marginTop: 14,
  },
  link: { alignSelf: 'center', marginTop: 16, paddingVertical: 4 },
  nota: {
    flexDirection: 'row', alignItems: 'center', gap: 7,
    marginTop: 28, paddingTop: 18, borderTopWidth: 1, borderTopColor: colors.border,
  },
});
