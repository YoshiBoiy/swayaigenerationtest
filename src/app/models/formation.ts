export interface Dancer {
    id: string | number;
    x: number;
    y: number;
}

export interface Formation {
    _id?: string;
    name?: string;
    coords: Dancer[];
    embedding?: number[];
    tags?: string[];
    score?: number; // Search score
}

export interface SearchResponse {
    results: Formation[];
}

export interface GenerateResponse {
    context: Formation[];
    generated: { name: string, type: string, coords: Dancer[] }[];
}
