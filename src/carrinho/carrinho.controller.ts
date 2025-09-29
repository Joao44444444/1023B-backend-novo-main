import { Request, Response } from "express";
import { db } from '../database/banco-mongo.js'
import { ObjectId } from 'bson'

interface ItemCarrinho {
    produtoId: string;
    quantidade: number;
    precoUnitario: number;
    nome: string;
}

interface Carrinho {
    usuarioId: string;
    itens: ItemCarrinho[];
    dataAtualizacao: Date;
    total: number;
}
class CarrinhoController {
    //adicionarItem
    async adicionarItem(req: Request, res: Response) {
        const { usuarioId, produtoId, quantidade } = req.body

        // validação básica
        if (!usuarioId || !produtoId || !quantidade) {
            return res.status(400).json({ error: 'usuarioId, produtoId e quantidade são obrigatórios' })
        }
        if (!ObjectId.isValid(produtoId)) {
            return res.status(400).json({ error: 'produtoId inválido' })
        }

        // Buscar o produto no banco de dados
        const produto = await db.collection('produtos').findOne({ _id: new ObjectId(produtoId) })
        if (!produto) {
            return res.status(404).json({ error: 'Produto não encontrado' })
        }

        // Monta item do carrinho com preço e nome atuais
        const item: ItemCarrinho = {
            produtoId: produtoId,
            quantidade: Number(quantidade),
            precoUnitario: Number((produto as any).preco),
            nome: (produto as any).nome,
        }

        // Verificar se um carrinho com o usuário já existe
        const existente = await db.collection('carrinhos').findOne({ usuarioId }) as Carrinho | null

        // Se não existir deve criar um novo carrinho
        if (!existente) {
            const novo: Carrinho = {
                usuarioId,
                itens: [item],
                dataAtualizacao: new Date(),
                total: item.quantidade * item.precoUnitario,
            }
            await db.collection('carrinhos').insertOne(novo)
            return res.status(201).json(novo)
        }

        // Se existir, deve adicionar o item ao carrinho existente (somando quantidade se já existir)
        const itens = [...existente.itens]
        const idx = itens.findIndex(i => i.produtoId === produtoId)
        if (idx >= 0) {
            itens[idx]!.quantidade += item.quantidade
        } else {
            itens.push(item)
        }

        // Calcular o total do carrinho
        const total = itens.reduce((acc, it) => acc + it.quantidade * it.precoUnitario, 0)

        const atualizado: Carrinho = {
            usuarioId: existente.usuarioId,
            itens,
            dataAtualizacao: new Date(),
            total,
        }

        // Atualizar a data de atualização do carrinho
        await db.collection('carrinhos').updateOne({ usuarioId }, { $set: { itens, total, dataAtualizacao: atualizado.dataAtualizacao } })
        return res.status(200).json(atualizado)
    }

    //removerItem
    //atualizarQuantidade
    //listar
    async listar(req: Request, res: Response) {
        const { usuarioId } = req.query as { usuarioId?: string }

        // listar todos
        if (!usuarioId) {
            const carrinhos = await db.collection('carrinhos').find().toArray()
            return res.status(200).json(carrinhos)
        }

        // listar um específico
        const carrinho = await db.collection('carrinhos').findOne({ usuarioId })
        if (!carrinho) {
            return res.status(404).json({ error: 'Carrinho não encontrado' })
        }
        return res.status(200).json(carrinho)
    }
    //remover                -> Remover o carrinho todo

}
export default new CarrinhoController();