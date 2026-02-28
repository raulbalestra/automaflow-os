// Invoice Provider Interface - Ready for real API integration

export interface InvoicePayload {
  os_number: string;
  client: {
    nome: string;
    cpf: string;
    email?: string;
    endereco?: string;
  };
  items: Array<{
    descricao: string;
    quantidade: number;
    valor_unitario: number;
    total: number;
  }>;
  mao_de_obra: number;
  total_geral: number;
}

export interface InvoiceResult {
  success: boolean;
  invoice_number: number;
  series: string;
  access_key: string;
  status: 'ISSUED' | 'ERROR';
  message?: string;
}

export interface CancelResult {
  success: boolean;
  status: 'CANCELED' | 'ERROR';
  message?: string;
}

export interface InvoiceProvider {
  issue(payload: InvoicePayload): Promise<InvoiceResult>;
  cancel(accessKey: string): Promise<CancelResult>;
}

// Generate 44-digit mock access key
function generateAccessKey(): string {
  let key = '';
  for (let i = 0; i < 44; i++) {
    key += Math.floor(Math.random() * 10).toString();
  }
  return key;
}

export class MockInvoiceProvider implements InvoiceProvider {
  async issue(payload: InvoicePayload): Promise<InvoiceResult> {
    // Simulate network delay
    await new Promise(r => setTimeout(r, 1500));
    return {
      success: true,
      invoice_number: Date.now() % 100000,
      series: '1',
      access_key: generateAccessKey(),
      status: 'ISSUED',
      message: 'NFS-e emitida com sucesso (MOCK)',
    };
  }

  async cancel(accessKey: string): Promise<CancelResult> {
    await new Promise(r => setTimeout(r, 1000));
    return {
      success: true,
      status: 'CANCELED',
      message: 'NFS-e cancelada com sucesso (MOCK)',
    };
  }
}

// TODO: Implement real provider
export class RealInvoiceProvider implements InvoiceProvider {
  async issue(_payload: InvoicePayload): Promise<InvoiceResult> {
    throw new Error('Real invoice provider not implemented. Integrate with your NFS-e API here.');
  }
  async cancel(_accessKey: string): Promise<CancelResult> {
    throw new Error('Real invoice provider not implemented.');
  }
}

export function getInvoiceProvider(type: 'MOCK' | 'REAL_PROVIDER' = 'MOCK'): InvoiceProvider {
  if (type === 'REAL_PROVIDER') return new RealInvoiceProvider();
  return new MockInvoiceProvider();
}
