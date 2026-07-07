import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  CalendarClock,
  ClipboardList,
  Filter,
  PackagePlus,
  Plus,
  RefreshCcw,
  Save,
  Truck,
  Users,
} from 'lucide-react';
import './styles.css';

type Status = 'CRIADA' | 'PLANEJADA' | 'AGENDADA' | 'EM_TRANSPORTE' | 'ENTREGUE';

type TransportType = {
  id: string;
  name: string;
  description?: string | null;
  active: boolean;
};

type Client = {
  id: string;
  name: string;
  document: string;
  authorizedTypes: TransportType[];
};

type Item = {
  id: string;
  sku: string;
  name: string;
  unitOfMeasure: string;
};

type SalesOrderItem = {
  id: string;
  quantity: string;
  item: Item;
};

type SalesOrder = {
  id: string;
  status: Status;
  clientId: string;
  transportTypeId: string;
  deliveryDate?: string | null;
  deliveryWindow?: string | null;
  createdAt: string;
  client: Client;
  transportType: TransportType;
  items: SalesOrderItem[];
};

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const STATUSES: Status[] = ['CRIADA', 'PLANEJADA', 'AGENDADA', 'EM_TRANSPORTE', 'ENTREGUE'];

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers },
    ...options,
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const message = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new Error(message || 'Falha ao processar requisicao.');
  }
  return response.json() as Promise<T>;
}

function App() {
  const [tab, setTab] = useState('orders');
  const [clients, setClients] = useState<Client[]>([]);
  const [transports, setTransports] = useState<TransportType[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [orders, setOrders] = useState<SalesOrder[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [filters, setFilters] = useState({ status: '', clientId: '', transportTypeId: '', from: '', to: '' });
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const selectedOrder = useMemo(
    () => orders.find((order) => order.id === selectedOrderId) ?? orders[0],
    [orders, selectedOrderId],
  );

  async function loadBaseData() {
    setBusy(true);
    setNotice('');
    try {
      const [clientData, transportData, itemData] = await Promise.all([
        api<Client[]>('/clients'),
        api<TransportType[]>('/transport-types'),
        api<Item[]>('/items'),
      ]);
      setClients(clientData);
      setTransports(transportData);
      setItems(itemData);
      await loadOrders();
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function loadOrders(nextFilters = filters) {
    const params = new URLSearchParams(
      Object.entries(nextFilters).filter(([, value]) => Boolean(value)),
    );
    const data = await api<SalesOrder[]>(`/sales-orders${params.size ? `?${params}` : ''}`);
    setOrders(data);
    if (data.length && !data.some((order) => order.id === selectedOrderId)) {
      setSelectedOrderId(data[0].id);
    }
  }

  async function run(action: () => Promise<void>, success: string) {
    setBusy(true);
    setNotice('');
    try {
      await action();
      setNotice(success);
    } catch (error) {
      setNotice((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void loadBaseData();
  }, []);

  return (
    <main className="shell">
      <aside className="sidebar">
        <div>
          <strong>OVGS</strong>
          <span>Ordens de Venda</span>
        </div>
        <button className={tab === 'orders' ? 'active' : ''} onClick={() => setTab('orders')}>
          <ClipboardList size={18} /> Operacao
        </button>
        <button className={tab === 'schedule' ? 'active' : ''} onClick={() => setTab('schedule')}>
          <CalendarClock size={18} /> Agendamento
        </button>
        <button className={tab === 'catalogs' ? 'active' : ''} onClick={() => setTab('catalogs')}>
          <PackagePlus size={18} /> Cadastros
        </button>
      </aside>

      <section className="content">
        <header className="topbar">
          <div>
            <h1>{tab === 'orders' ? 'Monitoramento operacional' : tab === 'schedule' ? 'Central de agendamento' : 'Cadastros basicos'}</h1>
            <p>{orders.length} ordens carregadas</p>
          </div>
          <button className="iconButton" onClick={() => void loadBaseData()} title="Atualizar" disabled={busy}>
            <RefreshCcw size={18} />
          </button>
        </header>

        {notice && <div className="notice">{notice}</div>}

        {tab === 'orders' && (
          <OrdersView
            clients={clients}
            transports={transports}
            items={items}
            orders={orders}
            filters={filters}
            setFilters={setFilters}
            busy={busy}
            onApplyFilters={(next) => run(async () => loadOrders(next), 'Filtros aplicados.')}
            onCreate={(payload) =>
              run(async () => {
                await api('/sales-orders', { method: 'POST', body: JSON.stringify(payload) });
                await loadOrders();
              }, 'Ordem de venda criada.')
            }
            onStatus={(id, status) =>
              run(async () => {
                await api(`/sales-orders/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) });
                await loadOrders();
              }, 'Status atualizado.')
            }
          />
        )}

        {tab === 'schedule' && (
          <ScheduleView
            orders={orders}
            selectedOrder={selectedOrder}
            selectedOrderId={selectedOrderId}
            setSelectedOrderId={setSelectedOrderId}
            busy={busy}
            onSchedule={(id, payload) =>
              run(async () => {
                await api(`/sales-orders/${id}/schedule`, { method: 'PATCH', body: JSON.stringify(payload) });
                await loadOrders();
              }, 'Agendamento salvo.')
            }
          />
        )}

        {tab === 'catalogs' && (
          <CatalogsView
            clients={clients}
            transports={transports}
            items={items}
            busy={busy}
            onCreateTransport={(payload) =>
              run(async () => {
                await api('/transport-types', { method: 'POST', body: JSON.stringify(payload) });
                await loadBaseData();
              }, 'Tipo de transporte criado.')
            }
            onCreateItem={(payload) =>
              run(async () => {
                await api('/items', { method: 'POST', body: JSON.stringify(payload) });
                await loadBaseData();
              }, 'Item criado.')
            }
            onCreateClient={(payload) =>
              run(async () => {
                await api('/clients', { method: 'POST', body: JSON.stringify(payload) });
                await loadBaseData();
              }, 'Cliente criado.')
            }
          />
        )}
      </section>
    </main>
  );
}

function OrdersView(props: {
  clients: Client[];
  transports: TransportType[];
  items: Item[];
  orders: SalesOrder[];
  filters: { status: string; clientId: string; transportTypeId: string; from: string; to: string };
  setFilters: (filters: { status: string; clientId: string; transportTypeId: string; from: string; to: string }) => void;
  busy: boolean;
  onApplyFilters: (filters: { status: string; clientId: string; transportTypeId: string; from: string; to: string }) => void;
  onCreate: (payload: unknown) => void;
  onStatus: (id: string, status: Status) => void;
}) {
  const [form, setForm] = useState({ clientId: '', transportTypeId: '', itemId: '', quantity: 1 });

  return (
    <div className="grid two">
      <section className="panel">
        <h2><Filter size={18} /> Filtros</h2>
        <div className="formGrid">
          <select value={props.filters.status} onChange={(event) => props.setFilters({ ...props.filters, status: event.target.value })}>
            <option value="">Todos os status</option>
            {STATUSES.map((status) => <option key={status}>{status}</option>)}
          </select>
          <select value={props.filters.clientId} onChange={(event) => props.setFilters({ ...props.filters, clientId: event.target.value })}>
            <option value="">Todos os clientes</option>
            {props.clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
          </select>
          <select value={props.filters.transportTypeId} onChange={(event) => props.setFilters({ ...props.filters, transportTypeId: event.target.value })}>
            <option value="">Todos transportes</option>
            {props.transports.map((transport) => <option key={transport.id} value={transport.id}>{transport.name}</option>)}
          </select>
          <input type="date" value={props.filters.from} onChange={(event) => props.setFilters({ ...props.filters, from: event.target.value })} />
          <input type="date" value={props.filters.to} onChange={(event) => props.setFilters({ ...props.filters, to: event.target.value })} />
          <button onClick={() => props.onApplyFilters(props.filters)} disabled={props.busy}><Filter size={16} /> Aplicar</button>
        </div>
      </section>

      <section className="panel">
        <h2><Plus size={18} /> Nova OV</h2>
        <div className="formGrid">
          <select value={form.clientId} onChange={(event) => setForm({ ...form, clientId: event.target.value })}>
            <option value="">Cliente</option>
            {props.clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
          </select>
          <select value={form.transportTypeId} onChange={(event) => setForm({ ...form, transportTypeId: event.target.value })}>
            <option value="">Transporte</option>
            {props.transports.map((transport) => <option key={transport.id} value={transport.id}>{transport.name}</option>)}
          </select>
          <select value={form.itemId} onChange={(event) => setForm({ ...form, itemId: event.target.value })}>
            <option value="">Item</option>
            {props.items.map((item) => <option key={item.id} value={item.id}>{item.sku} - {item.name}</option>)}
          </select>
          <input type="number" min="0.001" step="0.001" value={form.quantity} onChange={(event) => setForm({ ...form, quantity: Number(event.target.value) })} />
          <button
            disabled={props.busy || !form.clientId || !form.transportTypeId || !form.itemId}
            onClick={() => props.onCreate({ clientId: form.clientId, transportTypeId: form.transportTypeId, items: [{ itemId: form.itemId, quantity: form.quantity }] })}
          >
            <Save size={16} /> Criar
          </button>
        </div>
      </section>

      <section className="panel wide">
        <h2><ClipboardList size={18} /> Ordens</h2>
        <div className="table">
          <div className="row head"><span>OV</span><span>Cliente</span><span>Transporte</span><span>Status</span><span>Itens</span><span>Acao</span></div>
          {props.orders.map((order) => (
            <div className="row" key={order.id}>
              <span>{order.id.slice(0, 8)}</span>
              <span>{order.client.name}</span>
              <span>{order.transportType.name}</span>
              <span><b className={`status ${order.status.toLowerCase()}`}>{order.status}</b></span>
              <span>{order.items.map((line) => `${line.item.sku} (${line.quantity})`).join(', ')}</span>
              <select value="" onChange={(event) => props.onStatus(order.id, event.target.value as Status)}>
                <option value="">Avancar</option>
                {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
          ))}
          {!props.orders.length && <p className="empty">Nenhuma ordem encontrada.</p>}
        </div>
      </section>
    </div>
  );
}

function ScheduleView(props: {
  orders: SalesOrder[];
  selectedOrder?: SalesOrder;
  selectedOrderId: string;
  setSelectedOrderId: (id: string) => void;
  busy: boolean;
  onSchedule: (id: string, payload: { deliveryDate: string; deliveryWindow: string }) => void;
}) {
  const [deliveryDate, setDeliveryDate] = useState('');
  const [deliveryWindow, setDeliveryWindow] = useState('08:00-12:00');

  return (
    <div className="grid two">
      <section className="panel">
        <h2><CalendarClock size={18} /> Agenda</h2>
        <div className="formGrid">
          <select value={props.selectedOrderId} onChange={(event) => props.setSelectedOrderId(event.target.value)}>
            {props.orders.map((order) => <option key={order.id} value={order.id}>{order.id.slice(0, 8)} - {order.client.name}</option>)}
          </select>
          <input type="datetime-local" value={deliveryDate} onChange={(event) => setDeliveryDate(event.target.value)} />
          <select value={deliveryWindow} onChange={(event) => setDeliveryWindow(event.target.value)}>
            <option>08:00-12:00</option>
            <option>13:00-17:00</option>
            <option>18:00-22:00</option>
          </select>
          <button disabled={props.busy || !props.selectedOrder || !deliveryDate} onClick={() => props.selectedOrder && props.onSchedule(props.selectedOrder.id, { deliveryDate: new Date(deliveryDate).toISOString(), deliveryWindow })}>
            <Save size={16} /> Confirmar
          </button>
        </div>
      </section>
      <section className="panel">
        <h2>Detalhe</h2>
        {props.selectedOrder ? (
          <dl className="details">
            <dt>Cliente</dt><dd>{props.selectedOrder.client.name}</dd>
            <dt>Status</dt><dd>{props.selectedOrder.status}</dd>
            <dt>Entrega</dt><dd>{props.selectedOrder.deliveryDate ? new Date(props.selectedOrder.deliveryDate).toLocaleString('pt-BR') : 'Nao agendada'}</dd>
            <dt>Janela</dt><dd>{props.selectedOrder.deliveryWindow ?? '-'}</dd>
          </dl>
        ) : <p className="empty">Crie uma OV para agendar.</p>}
      </section>
    </div>
  );
}

function CatalogsView(props: {
  clients: Client[];
  transports: TransportType[];
  items: Item[];
  busy: boolean;
  onCreateTransport: (payload: unknown) => void;
  onCreateItem: (payload: unknown) => void;
  onCreateClient: (payload: unknown) => void;
}) {
  const [transportName, setTransportName] = useState('');
  const [item, setItem] = useState({ sku: '', name: '', unitOfMeasure: 'UN' });
  const [client, setClient] = useState({ name: '', document: '', authorizedTransportTypeIds: [] as string[] });

  function toggleTransport(id: string) {
    const exists = client.authorizedTransportTypeIds.includes(id);
    setClient({
      ...client,
      authorizedTransportTypeIds: exists
        ? client.authorizedTransportTypeIds.filter((typeId) => typeId !== id)
        : [...client.authorizedTransportTypeIds, id],
    });
  }

  return (
    <div className="grid three">
      <section className="panel">
        <h2><Truck size={18} /> Transportes</h2>
        <div className="formStack">
          <input placeholder="Nome" value={transportName} onChange={(event) => setTransportName(event.target.value)} />
          <button disabled={props.busy || !transportName} onClick={() => props.onCreateTransport({ name: transportName })}><Plus size={16} /> Criar</button>
        </div>
        <List values={props.transports.map((transport) => transport.name)} />
      </section>

      <section className="panel">
        <h2><PackagePlus size={18} /> Itens</h2>
        <div className="formStack">
          <input placeholder="SKU" value={item.sku} onChange={(event) => setItem({ ...item, sku: event.target.value })} />
          <input placeholder="Nome" value={item.name} onChange={(event) => setItem({ ...item, name: event.target.value })} />
          <input placeholder="Unidade" value={item.unitOfMeasure} onChange={(event) => setItem({ ...item, unitOfMeasure: event.target.value })} />
          <button disabled={props.busy || !item.sku || !item.name} onClick={() => props.onCreateItem(item)}><Plus size={16} /> Criar</button>
        </div>
        <List values={props.items.map((line) => `${line.sku} - ${line.name}`)} />
      </section>

      <section className="panel">
        <h2><Users size={18} /> Clientes</h2>
        <div className="formStack">
          <input placeholder="Nome" value={client.name} onChange={(event) => setClient({ ...client, name: event.target.value })} />
          <input placeholder="Documento" value={client.document} onChange={(event) => setClient({ ...client, document: event.target.value })} />
          <div className="checks">
            {props.transports.map((transport) => (
              <label key={transport.id}>
                <input type="checkbox" checked={client.authorizedTransportTypeIds.includes(transport.id)} onChange={() => toggleTransport(transport.id)} />
                {transport.name}
              </label>
            ))}
          </div>
          <button disabled={props.busy || !client.name || !client.document} onClick={() => props.onCreateClient(client)}><Plus size={16} /> Criar</button>
        </div>
        <List values={props.clients.map((line) => `${line.name} (${line.authorizedTypes.map((type) => type.name).join(', ') || 'sem transporte'})`)} />
      </section>
    </div>
  );
}

function List({ values }: { values: string[] }) {
  return (
    <ul className="list">
      {values.map((value) => <li key={value}>{value}</li>)}
      {!values.length && <li className="empty">Sem registros.</li>}
    </ul>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
