"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBloodRequestEmail = sendBloodRequestEmail;
async function sendBloodRequestEmail(to, body, requestId, appUrl) {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) {
        console.log('SENDGRID_API_KEY not set; skipping email to', to);
        return;
    }
    const fromEmail = process.env.SENDGRID_FROM || 'noreply@bloodsos.app';
    const fullBody = body + '\n\nRespond here: ' + appUrl + '/alert/' + requestId;
    const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
            Authorization: 'Bearer ' + apiKey,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            personalizations: [{ to: [{ email: to }] }],
            from: { email: fromEmail, name: 'Blood SOS' },
            subject: 'Emergency: Blood needed nearby',
            content: [{ type: 'text/plain', value: fullBody }],
        }),
    });
    if (!res.ok)
        throw new Error('SendGrid ' + res.status);
}
//# sourceMappingURL=emailService.js.map