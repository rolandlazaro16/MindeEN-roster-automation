import { SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';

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

  @SubscribeMessage('join')
  handleJoin(client: Socket, room: string) {
    if (room?.trim()) {
      client.join(room);
    }
  }

  emitAlert(alert: any) {
    if (alert?.tenantCompanyId) {
      this.server?.to(alert.tenantCompanyId).emit('alert:created', alert);
    } else {
      this.server?.emit('alert:created', alert);
    }
  }

  emitDashboardUpdate(data: any) {
    if (data?.tenantCompanyId) {
      this.server?.to(data.tenantCompanyId).emit('dashboard:update', data);
    } else {
      this.server?.emit('dashboard:update', data);
    }
  }
}
