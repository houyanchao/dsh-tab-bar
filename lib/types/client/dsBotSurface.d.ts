export declare function isDsBotSurface(ownerDocument?: Pick<Document, 'querySelector'>): boolean;
export declare function observeDsBotSurface(ownerDocument: Document, onChange: (active: boolean) => void): () => void;
export declare function useDsBotSurface(): boolean;
