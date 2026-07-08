import { Kafka } from 'kafkajs';
import nodemailer from 'nodemailer';
import dotenv from "dotenv";
dotenv.config();
export const startSendMailConsumer = async () => {
    try {
        const kafka = new Kafka({
            clientId: 'mail-service',
            brokers: [process.env.Kafka_Broker || "localhost:9092"]
        });
        const consumer = kafka.consumer({ groupId: "mail-service-group" });
        await consumer.connect();
        const topicName = "send-mail";
        await consumer.subscribe({ topic: topicName, fromBeginning: false });
        console.log("mail service consumer statred listening for sending mail");
        await consumer.run({
            eachMessage: async ({ topic, partition, message }) => {
                try {
                    const { to, subject, html } = JSON.parse(message.value?.toString() || '{}');
                    const transporter = nodemailer.createTransport({
                        host: "smtp.gmail.com",
                        port: 465,
                        secure: true,
                        auth: {
                            user: "cyrilvarghese595@gmail.com",
                            pass: "lcxvccndaarjgokd"
                        }
                    });
                    await transporter.sendMail({
                        from: "Hireheaven <no-reply>",
                        to,
                        subject,
                        html
                    });
                    console.log(`mail has been sent ${to}`);
                }
                catch (error) {
                    console.log("failef to send mail", error);
                }
            }
        });
    }
    catch (error) {
        console.log("failed to start kafka consumer", error);
    }
};
