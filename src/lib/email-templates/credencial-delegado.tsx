import * as React from 'react'
import { Body, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props { nome?: string; tipo?: string; eleicao?: string; data?: string; codigo?: string }

const Email = ({ nome, tipo, eleicao, data, codigo }: Props) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Sua credencial de votação — {eleicao ?? 'Eleição'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Credencial de votação</Heading>
        <Text style={text}>Olá {nome ?? 'Companheiro(a) Leão'},</Text>
        <Text style={text}>
          Você está credenciado(a) como delegado(a) ({tipo ?? 'titular'}) na eleição "{eleicao ?? ''}" — {data ?? ''}.
        </Text>
        <Section style={box}>
          <Text style={label}>Seu código de acesso para a votação</Text>
          <Text style={code}>{codigo ?? '------'}</Text>
        </Section>
        <Text style={text}>Guarde este código com segurança. Ele será solicitado na urna eletrônica.</Text>
        <Text style={footer}>Distrito LC-11 · Lions Connecta — Nós Servimos!</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Credencial — ${d['eleicao'] ?? 'Eleição'}`,
  displayName: 'Credencial de delegado',
  previewData: { nome: 'André Luís Périssé da Silva', tipo: 'titular', eleicao: 'Eleição 2027', data: '29/09/2026', codigo: '128605' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, sans-serif' }
const container = { padding: '24px 28px', maxWidth: '560px' }
const h1 = { color: '#003DA5', fontSize: '22px', margin: '0 0 16px' }
const text = { color: '#1f2937', fontSize: '15px', lineHeight: '22px' }
const box = { backgroundColor: '#f1f5fb', border: '1px solid #c7d6ef', borderRadius: '10px', padding: '12px 16px', margin: '16px 0', textAlign: 'center' as const }
const label = { color: '#475569', fontSize: '13px', margin: '0' }
const code = { color: '#003DA5', fontSize: '30px', fontWeight: 'bold', letterSpacing: '6px', margin: '6px 0 0' }
const footer = { color: '#64748b', fontSize: '12px', marginTop: '24px' }
