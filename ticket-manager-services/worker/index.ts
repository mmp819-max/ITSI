import Broker from "rascal";
import { rascalConfig } from "./rascalConfig";

const start = async () => {
  try {
    const broker = await Broker.BrokerAsPromised.create(rascalConfig);
    broker.on("error", (err: any) => {
      console.error("Broker error", err);
    });

    const subscription = await broker.subscribe("ticket_created_sub");
    subscription
      .on("message", (message: any, content: any, ackOrNack: any) => {
        try {
          // Content is already parsed if content-type is application/json,
          // but let's ensure we handle it.
          let ticketData = content;

          if (
            ticketData &&
            ticketData.type === "Buffer" &&
            Array.isArray(ticketData.data)
          ) {
            const rawString = Buffer.from(ticketData.data).toString("utf-8");
            ticketData = JSON.parse(rawString);
          } else if (Buffer.isBuffer(content)) {
            ticketData = JSON.parse(content.toString("utf-8"));
          }

          if (!ticketData || typeof ticketData !== "object") {
            console.error(
              ` [!] Mensaje no es JSON válido o es nulo: ${content}`,
            );
            ackOrNack(new Error("Invalid JSON"), {
              strategy: "nack",
              defer: 0,
              requeue: false,
            });
            return;
          }

          if (!ticketData.asunto) {
            console.error(
              ` [!] Mensaje malformado (sin asunto): ${JSON.stringify(ticketData)}`,
            );
            // Nack without requeue to send to DLX
            ackOrNack(new Error("Missing asunto"), {
              strategy: "nack",
              defer: 0,
              requeue: false,
            });
            return;
          }

          console.log(
            ` [x] Recibido y procesado nuevo ticket: ID=${ticketData.id}, Asunto='${ticketData.asunto}'`,
          );
          ackOrNack();
        } catch (err) {
          console.error("Error processing message", err);
          ackOrNack(err, { strategy: "nack", defer: 0, requeue: false });
        }
      })
      .on("error", (err: any) => {
        console.error("Subscription error", err);
      });

    console.log(" [*] Worker esperando mensajes. Para salir presione CTRL+C");
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
};

start();
