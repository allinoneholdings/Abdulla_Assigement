export const bookingConfirmationTemplate = (data: any) => {
  const {
    customerName,
    bookingNumber,
    resourceName,
    resourceType,
    startDateTime,
    endDateTime,
    status = 'CONFIRMED'
  } = data;

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #ddd; border-radius: 8px;">
      <h2 style="color: #2c3e50; text-align: center;">Booking Confirmation</h2>
      <p>Dear <strong>${customerName}</strong>,</p>
      <p>Great news! Your booking has been successfully <strong>${status}</strong>.</p>
      
      <div style="background-color: #f9f9f9; padding: 15px; border-radius: 5px; margin: 20px 0;">
        <p style="margin: 5px 0;"><strong>Booking Number:</strong> ${bookingNumber}</p>
        <p style="margin: 5px 0;"><strong>Resource:</strong> ${resourceName} (${resourceType})</p>
        <p style="margin: 5px 0;"><strong>Check-in:</strong> ${new Date(startDateTime).toLocaleString()}</p>
        <p style="margin: 5px 0;"><strong>Check-out:</strong> ${new Date(endDateTime).toLocaleString()}</p>
      </div>

      <p>If you have any questions or need to make changes, please contact our support team and mention your booking number.</p>
      <p>Thank you for choosing us!</p>
      <br>
      <p style="color: #7f8c8d; font-size: 12px; text-align: center;">This is an automated message. Please do not reply directly to this email.</p>
    </div>
  `;

  const text = `
Dear ${customerName},

Your booking is ${status}!

Booking Number: ${bookingNumber}
Resource: ${resourceName} (${resourceType})
Check-in: ${new Date(startDateTime).toLocaleString()}
Check-out: ${new Date(endDateTime).toLocaleString()}

Thank you for choosing us!
  `.trim();

  return { html, text };
};
