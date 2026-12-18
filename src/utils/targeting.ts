/**
 * The rule of the channels: a message without id (missing, null or empty) reaches every component of its channel; a
 * message with an id reaches the component that has it.
 */
export function isTargeted(messageId: string | undefined | null, ownId: string): boolean
{
    return messageId === undefined || messageId === null || messageId === '' || messageId === ownId;
}
