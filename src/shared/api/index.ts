export {
  URL_BASE_API,
  ErroApi,
  clienteApi,
  resolverUrlMidiaApi,
  type PayloadErroBackend,
} from './base';
export { ENDPOINTS_API } from './endpoints';
export {
  autenticacaoApi,
  type LoginRequestDto,
  type LoginResponseDto,
  type VerificarEmailRequestDto,
  type VerificarEmailResponseDto,
  type SolicitarCodigoRequestDto,
  type SolicitarCodigoResponseDto,
  type CadastroRequestDto,
  type CadastroResponseDto,
} from './autenticacao';
export {
  vitrineApi,
  catalogoApi,
  postsApi,
  diarioApi,
  estantesApi,
  type JogoResumoBackendDto,
  type FaixaDistribuicaoFogueirasBackendDto,
  type JogoMetricasLoggerBackendDto,
  type JogoDetalhesBackendDto,
  type BuscaCatalogoBackendDto,
  type PostBackendDto,
  type ComentarioBackendDto,
  type PostComComentariosBackendDto,
  type CurtidaBackendDto,
  type RegistroJogoUsuarioBackendDto,
  type BibliotecaUsuarioBackendDto,
  type SalvarAvaliacaoJogoBackendRequest,
  type AvaliacaoSalvaBackendDto,
  type GeneroVitrineBackendDto,
  type SecaoVitrineBackendDto,
  type VitrineHomeBackendDto,
} from './fogueiraApi';
export {
  moderacaoApi,
  type StatusSolicitacaoModerador,
  type CriarSolicitacaoModeradorRequestDto,
  type RecusarSolicitacaoModeradorRequestDto,
  type SolicitacaoModeradorResponseDto,
  type TipoAcaoModeracao,
  type SituacaoUsuarioModeracaoDto,
  type AcaoModeracaoDto,
  type ModeradorDto,
} from './moderacao';
export {
  notificacoesApi,
  type TipoNotificacaoBackend,
  type NotificacaoBackendDto,
  type PromocaoNotificacaoBackendDto,
  type ResumoNotificacoesBackendDto,
  type ContadorNotificacoesBackendDto,
  type MarcarTodasLidasBackendDto,
} from './notificacoes';
export {
  pesquisaApi,
  type TipoPesquisaGlobal,
  type JogoPesquisaBackendDto,
  type UsuarioPesquisaBackendDto,
  type PesquisaBackendDto,
} from './pesquisa';
export {
  contaApi,
  type AlterarSenhaRequestDto,
  type SolicitarTrocaEmailRequestDto,
  type SolicitarTrocaEmailResponseDto,
  type ConfirmarTrocaEmailRequestDto,
  type TrocaEmailResponseDto,
  type ExcluirContaRequestDto,
} from './conta';
export {
  denunciasApi,
  type TipoAlvoDenuncia,
  type CategoriaDenuncia,
  type StatusDenuncia,
  type AcaoResolucaoDenuncia,
  type CriarDenunciaRequestDto,
  type ResolverDenunciaRequestDto,
  type DescartarDenunciaRequestDto,
  type DenunciaBackendDto,
  type ListaDenunciasBackendDto,
} from './denuncias';
export {
  recomendacoesApi,
  type OrigemRecomendacao,
  type RecomendacoesParaVoceBackendDto,
  type JogosSimilaresBackendDto,
  type JogoEmComumBackendDto,
  type JogadorCompativelBackendDto,
  type CompatibilidadeJogadorBackendDto,
} from './recomendacoes';
