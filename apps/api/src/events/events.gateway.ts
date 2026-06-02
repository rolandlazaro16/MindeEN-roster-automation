import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

const corsOrigins = (process.env.WEB_ORIGIN || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

@WebSocketGateway({
  cors: {
    origin: corsOrigins,
    credentials: true,
  },
})
export class EventsGateway {
  @WebSocketServer()
  server: Server;

  emitAlert(alert: unknown) {
    this.server?.emit('alert:created', alert);
  }

  emitDashboardUpdate(data: unknown) {
    this.server?.emit('dashboard:update', data);
  }
}
