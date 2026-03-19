import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientKafka } from '@nestjs/microservices';

@Injectable()
export class KafkaProducerService implements OnModuleInit {
  private readonly logger = new Logger(KafkaProducerService.name);
  private connected = false;

  constructor(@Inject('KAFKA_CLIENT') private readonly client: ClientKafka) {}

  async onModuleInit() {
    try {
      await this.client.connect();
      this.connected = true;
      this.logger.log('Kafka producer conectado');
    } catch (err) {
      this.logger.warn(
        `Kafka indisponível no startup — eventos não serão publicados: ${(err as Error).message}`,
      );
    }
  }

  async publish(topic: string, message: unknown): Promise<void> {
    if (!this.connected) {
      this.logger.warn(`Kafka desconectado — evento no tópico "${topic}" descartado`);
      return;
    }
    try {
      this.client.emit(topic, { value: JSON.stringify(message) });
    } catch (err) {
      this.logger.error(
        `Erro ao publicar no tópico "${topic}": ${(err as Error).message}`,
      );
    }
  }
}
